import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { User } from '../../generated/prisma/client.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { SessionGuard } from '../../common/guards/session.guard.js';
import { readCookie } from '../../common/utils/cookies.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { AuthService, toUserJson } from './auth.service.js';
import { ChangeEmailDto, ChangePasswordDto, UpdateProfileDto } from './dto/account.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { SignupDto } from './dto/signup.dto.js';
import { SESSION_COOKIE, sessionCookieOptions } from './session-cookie.js';

/** Accounts for the dashboard. The browser keeps the login in an HttpOnly cookie. */
@ApiExcludeController()
@UseGuards(SameOriginGuard, ThrottlerGuard)
@Controller('api/auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        @Inject(appConfig.KEY) private readonly config: AppConfig
    ) {}

    @Post('signup')
    async signup(@Body() dto: SignupDto, @Res({ passthrough: true }) res: Response) {
        const { user, token } = await this.authService.signup(dto);
        res.cookie(SESSION_COOKIE, token, sessionCookieOptions(this.config.publicUrl));
        return user;
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
        const { user, token } = await this.authService.login(dto);
        res.cookie(SESSION_COOKIE, token, sessionCookieOptions(this.config.publicUrl));
        return user;
    }

    @Post('logout')
    @SkipThrottle({ auth: true })
    @HttpCode(HttpStatus.NO_CONTENT)
    async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const token = readCookie(req.headers.cookie, SESSION_COOKIE);
        if (token) await this.authService.logout(token);

        res.clearCookie(SESSION_COOKIE, { path: '/' });
    }

    @Post('forgot-password')
    @HttpCode(HttpStatus.NO_CONTENT)
    async forgotPassword(@Body() dto: ForgotPasswordDto) {
        await this.authService.forgotPassword(dto.email);
    }

    @Post('reset-password')
    @HttpCode(HttpStatus.OK)
    async resetPassword(@Body() dto: ResetPasswordDto, @Res({ passthrough: true }) res: Response) {
        const { user, token } = await this.authService.resetPassword(dto);
        res.cookie(SESSION_COOKIE, token, sessionCookieOptions(this.config.publicUrl));
        return user;
    }

    /**
     * Who is logged in, or null: the site asks on every page, and a visitor who isn't logged in
     * is a normal answer here, not an error (no red 401 in the browser's console)
     */
    @Get('session')
    @SkipThrottle({ auth: true })
    async session(@Req() req: Request) {
        const token = readCookie(req.headers.cookie, SESSION_COOKIE);
        const user = token ? await this.authService.findUserBySession(token) : null;
        return { user: user ? toUserJson(user) : null };
    }

    @Get('me')
    @SkipThrottle({ auth: true })
    @UseGuards(SessionGuard)
    me(@CurrentUser() user: User) {
        return toUserJson(user);
    }

    @Patch('profile')
    @SkipThrottle({ auth: true })
    @UseGuards(SessionGuard)
    updateProfile(@CurrentUser() user: User, @Body() dto: UpdateProfileDto) {
        return this.authService.updateProfile(user, dto);
    }

    /** Needs the current password; counts towards the login limit, so it can't be used to guess it */
    @Patch('email')
    @UseGuards(SessionGuard)
    changeEmail(@CurrentUser() user: User, @Body() dto: ChangeEmailDto) {
        return this.authService.changeEmail(user, dto);
    }

    @Patch('password')
    @HttpCode(HttpStatus.NO_CONTENT)
    @UseGuards(SessionGuard)
    async changePassword(@CurrentUser() user: User, @Body() dto: ChangePasswordDto, @Req() req: Request) {
        // SessionGuard let the request in, so the cookie is there
        await this.authService.changePassword(user, dto, readCookie(req.headers.cookie, SESSION_COOKIE) ?? '');
    }
}
