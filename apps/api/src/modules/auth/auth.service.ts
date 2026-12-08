import {
    BadRequestException,
    ConflictException,
    Inject,
    Injectable,
    Logger,
    ServiceUnavailableException,
    UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '../../generated/prisma/client.js';
import { newId } from '../../common/utils/ids.js';
import { isUniqueViolation } from '../../common/utils/prisma-errors.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import type { ChangeEmailDto, ChangePasswordDto, UpdateProfileDto } from './dto/account.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { SignupDto } from './dto/signup.dto.js';
import { SESSION_TTL_MS } from './session-cookie.js';

const RESET_TTL_MS = 30 * 60_000;

/** What the dashboard may know about a user: never the password hash */
export function toUserJson(user: User) {
    return { id: user.id, object: 'user' as const, email: user.email, name: user.name, createdAt: user.createdAt.toISOString() };
}

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private readonly prismaService: PrismaService,
        private readonly mailService: MailService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    /** A new account, logged in right away */
    async signup(dto: SignupDto) {
        const passwordHash = await argon2.hash(dto.password);

        try {
            const user = await this.prismaService.user.create({ data: { id: newId('usr'), email: dto.email, passwordHash } });
            return { user: toUserJson(user), token: await this.createSession(user.id) };
        } catch (error) {
            if (isUniqueViolation(error)) {
                throw new ConflictException('This email already has an account');
            }
            throw error;
        }
    }

    async login(dto: LoginDto) {
        const user = await this.prismaService.user.findUnique({ where: { email: dto.email } });

        // The same answer for a wrong email and a wrong password: nobody learns which emails have accounts
        if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
            throw new UnauthorizedException('Email or password is wrong');
        }

        return { user: toUserJson(user), token: await this.createSession(user.id) };
    }

    async logout(token: string) {
        await this.prismaService.session.deleteMany({ where: { tokenHash: this.hashToken(token) } });
    }

    /**
     * Email a one-time link to set a new password. Answers the same whether the email has an account
     * or not, so nobody can check emails here.
     */
    async forgotPassword(email: string) {
        const user = await this.prismaService.user.findUnique({ where: { email } });
        if (!user) return;

        const token = randomBytes(32).toString('base64url');

        await this.prismaService.passwordReset.create({
            data: { id: newId('pwr'), tokenHash: this.hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + RESET_TTL_MS) },
        });

        const link = `${this.config.publicUrl}/reset-password?token=${token}`;

        await this.sendResetEmail(user.email, link);
    }

    /** The mail service can be down: say so plainly instead of a bare 500, the cause goes to the log */
    private async sendResetEmail(to: string, link: string) {
        try {
            await this.mailService.send({
                to,
                subject: 'Reset your FakePay password',
                text: [
                    'Someone asked to reset the password of your FakePay account.',
                    '',
                    `Set a new password: ${link}`,
                    '',
                    "The link works once and for 30 minutes. If it wasn't you, ignore this email: your password stays the same.",
                ].join('\n'),
            });
        } catch (error) {
            this.logger.error(`Reset email to ${to} not sent: ${error instanceof Error ? error.message : String(error)}`);
            throw new ServiceUnavailableException("Couldn't send the email right now. Try again in a minute.");
        }
    }

    /** Set a new password with the link from the email. Every other login ends; this browser stays logged in. */
    async resetPassword(dto: ResetPasswordDto) {
        const passwordHash = await argon2.hash(dto.password);

        const user = await this.prismaService.$transaction(async (tx) => {
            const reset = await tx.passwordReset.findUnique({ where: { tokenHash: this.hashToken(dto.token) }, include: { user: true } });

            // usedAt in the update's where: two clicks at once, only one wins
            const used = reset
                ? await tx.passwordReset.updateMany({
                      where: { id: reset.id, usedAt: null, expiresAt: { gt: new Date() } },
                      data: { usedAt: new Date() },
                  })
                : { count: 0 };

            if (!reset || used.count === 0) {
                throw new BadRequestException('This reset link is invalid or has expired. Ask for a new one.');
            }

            // Older links from other emails stop working too: whoever has an old email can't reset again
            await tx.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } });
            await tx.session.deleteMany({ where: { userId: reset.userId } });
            return tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
        });

        return { user: toUserJson(user), token: await this.createSession(user.id) };
    }

    async updateProfile(user: User, dto: UpdateProfileDto) {
        const updated = await this.prismaService.user.update({ where: { id: user.id }, data: { name: dto.name || null } });
        return toUserJson(updated);
    }

    async changeEmail(user: User, dto: ChangeEmailDto) {
        await this.checkPassword(user, dto.password);
        if (dto.email === user.email) return toUserJson(user);

        try {
            const updated = await this.prismaService.user.update({ where: { id: user.id }, data: { email: dto.email } });
            return toUserJson(updated);
        } catch (error) {
            if (isUniqueViolation(error)) {
                throw new ConflictException('This email already has an account');
            }
            throw error;
        }
    }

    /** A new password logs out every other browser; the one that changed it stays in */
    async changePassword(user: User, dto: ChangePasswordDto, currentToken: string) {
        await this.checkPassword(user, dto.currentPassword);
        const passwordHash = await argon2.hash(dto.newPassword);

        await this.prismaService.$transaction([
            this.prismaService.user.update({ where: { id: user.id }, data: { passwordHash } }),
            this.prismaService.session.deleteMany({ where: { userId: user.id, tokenHash: { not: this.hashToken(currentToken) } } }),
            this.prismaService.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
        ]);
    }

    /** A wrong password is a form error (400), not a 401: the person stays logged in */
    private async checkPassword(user: User, password: string) {
        if (!(await argon2.verify(user.passwordHash, password))) {
            throw new BadRequestException('The current password is wrong');
        }
    }

    /** The user behind a session cookie, or null when it is unknown or ran out */
    async findUserBySession(token: string): Promise<User | null> {
        const session = await this.prismaService.session.findUnique({
            where: { tokenHash: this.hashToken(token) },
            include: { user: true },
        });

        if (!session || session.expiresAt <= new Date()) return null;

        return session.user;
    }

    /** A random token for the cookie; only its hash is stored, like a password */
    async createSession(userId: string): Promise<string> {
        const token = randomBytes(32).toString('base64url');

        await this.prismaService.session.create({
            data: { id: newId('ses'), tokenHash: this.hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
        });

        return token;
    }

    hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }
}
