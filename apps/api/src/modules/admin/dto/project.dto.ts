import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';
import { CreateProjectDto } from '../../projects/dto/project.dto.js';

export { UpdateProjectDto } from '../../projects/dto/project.dto.js';

export class CreateProjectForUserDto extends CreateProjectDto {
    @ApiProperty({ example: 'usr_4fQa9Lx2Rm7Tz0Vb8Kc3Wd6Y', description: 'Owner of the project' })
    @IsString()
    @Length(1, 40)
    userId: string;
}
