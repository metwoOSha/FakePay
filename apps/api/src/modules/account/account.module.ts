import { Module } from '@nestjs/common';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
    controllers: [AccountController],
    providers: [AccountService, ProjectKeyGuard],
    exports: [AccountService],
})
export class AccountModule {}
