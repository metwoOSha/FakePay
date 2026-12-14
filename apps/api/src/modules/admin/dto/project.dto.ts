import { IsString, Length } from 'class-validator';
import { CreateProjectDto } from '../../projects/dto/project.dto.js';

export { UpdateProjectDto } from '../../projects/dto/project.dto.js';

export class CreateProjectForUserDto extends CreateProjectDto {
    @IsString()
    @Length(1, 40)
    userId: string;
}
