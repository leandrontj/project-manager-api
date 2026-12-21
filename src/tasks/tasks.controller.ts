import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { IdParamDto } from '../common/id-param.dto';

import { CreateTaskDto } from './dto/create-task.dto';

import {
  ParticipantsDto,
  ProgressDto,
  StatusDto,
  UpdateTaskDto,
} from './dto/update-task.dto';

import { TasksService } from './tasks.service';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
  ) {}

  @Post()
  create(@Body() dto: CreateTaskDto) {
    return this.tasks.create(dto);
  }

  @Get()
  findAll() {
    return this.tasks.findAll();
  }

  @Get(':id')
  findOne(@Param() params: IdParamDto) {
    return this.tasks.findOne(params.id);
  }

  @Patch(':id')
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.update(params.id, dto);
  }

  @Patch(':id/status')
  changeStatus(
    @Param() params: IdParamDto,
    @Body() dto: StatusDto,
  ) {
    return this.tasks.update(params.id, dto);
  }

  @Patch(':id/progress')
  changeProgress(
    @Param() params: IdParamDto,
    @Body() dto: ProgressDto,
  ) {
    return this.tasks.update(params.id, dto);
  }

  @Patch(':id/participants')
  changeParticipants(
    @Param() params: IdParamDto,
    @Body() dto: ParticipantsDto,
  ) {
    return this.tasks.update(params.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param() params: IdParamDto) {
    return this.tasks.remove(params.id);
  }
}