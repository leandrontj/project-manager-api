import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';

import { UsersService } from '../users/users.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task, type TaskDocument } from './schemas/task.schema';

const people = [
  {
    path: 'createdBy',
    select: 'name email photoUrl',
  },
  {
    path: 'participants',
    select: 'name email photoUrl',
  },
];

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name)
    private readonly tasks: Model<Task>,

    private readonly users: UsersService,
  ) {}

  private checkDates(start: Date, end: Date) {
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start > end
    ) {
      throw new BadRequestException(
        'A data de término deve ser igual ou posterior ao início.',
      );
    }
  }

  async create(dto: CreateTaskDto): Promise<TaskDocument> {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    this.checkDates(startDate, endDate);

    await this.users.assertExist([
      dto.createdBy,
      ...dto.participants,
    ]);

    const task = await this.tasks.create({
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      status: dto.status,
      progress: dto.progress,
      createdBy: new Types.ObjectId(dto.createdBy),
      participants: dto.participants.map(
        (id) => new Types.ObjectId(id),
      ),
      startDate,
      endDate,
    });

    return task.populate(people);
  }

  async findAll(): Promise<TaskDocument[]> {
    return this.tasks
      .find()
      .sort({ createdAt: -1 })
      .populate(people)
      .exec();
  }

  async findOne(id: string): Promise<TaskDocument> {
    const task = await this.tasks
      .findById(id)
      .populate(people)
      .exec();

    if (!task) {
      throw new NotFoundException(
        'Tarefa não encontrada.',
      );
    }

    return task;
  }

  async update(
    id: string,
    dto: UpdateTaskDto,
  ): Promise<TaskDocument> {
    if (
      Object.values(dto).every(
        (value) => value === undefined,
      )
    ) {
      throw new BadRequestException(
        'Envie pelo menos um campo para atualizar.',
      );
    }

    const task = await this.tasks.findById(id).exec();

    if (!task) {
      throw new NotFoundException(
        'Tarefa não encontrada.',
      );
    }

    if (dto.startDate !== undefined) {
      task.startDate = new Date(dto.startDate);
    }

    if (dto.endDate !== undefined) {
      task.endDate = new Date(dto.endDate);
    }

    this.checkDates(task.startDate, task.endDate);

    if (dto.participants !== undefined) {
      await this.users.assertExist(dto.participants);

      task.participants = dto.participants.map(
        (value) => new Types.ObjectId(value),
      );
    }

    if (dto.title !== undefined) {
      task.title = dto.title;
    }

    if (dto.description !== undefined) {
      task.description = dto.description;
    }

    if (dto.status !== undefined) {
      task.status = dto.status;
    }

    if (dto.priority !== undefined) {
      task.priority = dto.priority;
    }

    if (dto.progress !== undefined) {
      task.progress = dto.progress;
    }

    try {
      await task.save();
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === 'VersionError'
      ) {
        throw new ConflictException(
          'A tarefa mudou. Consulte a versão atual e tente de novo.',
        );
      }

      throw error;
    }

    return task.populate(people);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.tasks
      .findByIdAndDelete(id)
      .exec();

    if (!deleted) {
      throw new NotFoundException(
        'Tarefa não encontrada.',
      );
    }
  }
}