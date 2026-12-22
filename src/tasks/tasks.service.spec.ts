import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import type { CreateTaskDto } from './dto/create-task.dto';
import { Task } from './schemas/task.schema';
import { TaskPriority, TaskStatus } from './task.enums';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;

  const model = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };

  const users = { assertExist: jest.fn() };

  const id = new Types.ObjectId().toString();
  const creator = new Types.ObjectId().toString();
  const participant = new Types.ObjectId().toString();

  const dto = {
    title: 'Revisar API',
    description: 'Conferir as rotas',
    status: TaskStatus.Todo,
    priority: TaskPriority.High,
    progress: 0,
    createdBy: creator,
    participants: [participant],
    startDate: '2027-01-10',
    endDate: '2027-01-15',
  } satisfies CreateTaskDto;

  beforeEach(async () => {
    jest.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getModelToken(Task.name), useValue: model },
        { provide: UsersService, useValue: users },
      ],
    }).compile();

    service = module.get(TasksService);
  });

  function query(result: unknown) {
    return {
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(result),
    };
  }

  function storedTask() {
    const task = {
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      progress: 60,
      save: jest.fn().mockResolvedValue(undefined),
      populate: jest.fn().mockReturnThis(),
    };

    model.findById.mockReturnValue(query(task));
    return task;
  }

  it('valida os usuários e cria a tarefa com IDs e datas convertidos', async () => {
    const task = { populate: jest.fn().mockReturnThis() };
    model.create.mockResolvedValue(task);

    await expect(service.create(dto)).resolves.toBe(task);

    expect(task.populate).toHaveBeenCalledTimes(1);
    expect(users.assertExist).toHaveBeenCalledWith([creator, participant]);

    expect(model.create).toHaveBeenCalledWith({
      ...dto,
      createdBy: new Types.ObjectId(creator),
      participants: [new Types.ObjectId(participant)],
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });
  });

  it('recusa datas invertidas antes de criar a tarefa', async () => {
    const invalid = { ...dto, endDate: '2027-01-09' };

    await expect(service.create(invalid)).rejects.toThrow(BadRequestException);

    expect(model.create).not.toHaveBeenCalled();
  });

  it('não cria a tarefa se um usuário não existir', async () => {
    users.assertExist.mockRejectedValue(new NotFoundException());

    await expect(service.create(dto)).rejects.toThrow(NotFoundException);

    expect(model.create).not.toHaveBeenCalled();
  });

  it('lista as tarefas da mais recente para a mais antiga', async () => {
    const list = query([dto]);
    model.find.mockReturnValue(list);

    await expect(service.findAll()).resolves.toEqual([dto]);

    expect(list.sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('consulta uma tarefa pelo ID', async () => {
    model.findById.mockReturnValue(query(dto));

    await expect(service.findOne(id)).resolves.toEqual(dto);

    expect(model.findById).toHaveBeenCalledWith(id);
  });

  it('avisa quando a tarefa não existe', async () => {
    model.findById.mockReturnValue(query(null));

    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
  });

  it('recusa uma atualização vazia', async () => {
    await expect(service.update(id, {})).rejects.toThrow(BadRequestException);

    expect(model.findById).not.toHaveBeenCalled();
  });

  it('recusa a edição de uma tarefa inexistente', async () => {
    model.findById.mockReturnValue(query(null));

    await expect(service.update(id, { progress: 10 })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('permite zerar o progresso e preserva a data de término', async () => {
    const task = storedTask();

    await service.update(id, { progress: 0 });

    expect(task.progress).toBe(0);
    expect(task.endDate).toEqual(new Date(dto.endDate));
    expect(task.save).toHaveBeenCalledTimes(1);
  });

  it('atualiza os participantes, o status e os dados da tarefa', async () => {
    const task = storedTask();

    const changes = {
      title: 'Revisão final',
      description: 'Validar o Kanban',
      status: TaskStatus.InProgress,
      priority: TaskPriority.Medium,
      participants: [creator, participant],
      endDate: '2027-01-20',
    };

    await service.update(id, changes);

    expect(users.assertExist).toHaveBeenCalledWith(changes.participants);

    expect(task).toMatchObject({
      ...changes,
      participants: [
        new Types.ObjectId(creator),
        new Types.ObjectId(participant),
      ],
      endDate: new Date(changes.endDate),
    });

    expect(task.save).toHaveBeenCalledTimes(1);
  });

  it('compara a nova data de início com o término já salvo', async () => {
    const task = storedTask();

    await expect(
      service.update(id, { startDate: '2027-01-16' }),
    ).rejects.toThrow(BadRequestException);

    expect(task.save).not.toHaveBeenCalled();
  });

  it('não salva participantes inexistentes', async () => {
    const task = storedTask();

    users.assertExist.mockRejectedValue(new NotFoundException());

    await expect(
      service.update(id, { participants: [participant] }),
    ).rejects.toThrow(NotFoundException);

    expect(users.assertExist).toHaveBeenCalledWith([participant]);
    expect(task.save).not.toHaveBeenCalled();
  });

  it('converte erro de versão em conflito de edição', async () => {
    const task = storedTask();

    const error = new Error('Versão desatualizada');
    error.name = 'VersionError';

    task.save.mockRejectedValue(error);

    await expect(service.update(id, { progress: 80 })).rejects.toThrow(
      ConflictException,
    );
  });

  it('preserva outros erros de gravação', async () => {
    const task = storedTask();

    const error = new Error('Falha no banco');
    task.save.mockRejectedValue(error);

    await expect(service.update(id, { progress: 80 })).rejects.toBe(error);
  });

  it('exclui uma tarefa existente', async () => {
    model.findByIdAndDelete.mockReturnValue(query(dto));

    await expect(service.remove(id)).resolves.toBeUndefined();

    expect(model.findByIdAndDelete).toHaveBeenCalledWith(id);
  });

  it('recusa a exclusão de uma tarefa inexistente', async () => {
    model.findByIdAndDelete.mockReturnValue(query(null));

    await expect(service.remove(id)).rejects.toThrow(NotFoundException);
  });
});
