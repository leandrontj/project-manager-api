import {
  OmitType,
  PartialType,
  PickType,
} from '@nestjs/mapped-types';

import { CreateTaskDto } from './create-task.dto';

export class UpdateTaskDto extends PartialType(
  OmitType(CreateTaskDto, ['createdBy'] as const),
  {
    skipNullProperties: false,
  },
) {}

export class StatusDto extends PickType(
  CreateTaskDto,
  ['status'] as const,
) {}

export class ProgressDto extends PickType(
  CreateTaskDto,
  ['progress'] as const,
) {}

export class ParticipantsDto extends PickType(
  CreateTaskDto,
  ['participants'] as const,
) {}