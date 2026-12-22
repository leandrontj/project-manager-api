import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

import { TaskPriority, TaskStatus } from '../task.enums';

export class CreateTaskDto {
  @IsString()
  @Matches(/\S/, {
    message: 'O título é obrigatório.',
  })
  title!: string;

  @IsString()
  @Matches(/\S/, {
    message: 'A descrição é obrigatória.',
  })
  description!: string;

  @IsEnum(TaskStatus)
  status!: TaskStatus;

  @IsEnum(TaskPriority)
  priority!: TaskPriority;

  @IsNumber({
    allowInfinity: false,
    allowNaN: false,
  })
  @Min(0)
  @Max(100)
  progress!: number;

  @IsMongoId()
  createdBy!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((id: unknown) =>
    typeof id === 'string' ? id.toLowerCase() : id,
  )
  @IsMongoId({ each: true })
  participants!: string[];

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  startDate!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  endDate!: string;
}
