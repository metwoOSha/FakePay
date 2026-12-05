import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '../../generated/prisma/client.js';
import { newId } from '../../common/utils/ids.js';
import { isUniqueViolation } from '../../common/utils/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { SignupDto } from './dto/signup.dto.js';
import { SESSION_TTL_MS } from './session-cookie.js';

/** What the dashboard may know about a user: never the password hash */
export function toUserJson(user: User) {
    return { id: user.id, object: 'user' as const, email: user.email, createdAt: user.createdAt.toISOString() };
}

@Injectable()
export class AuthService {
    constructor(private readonly prismaService: PrismaService) {}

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
