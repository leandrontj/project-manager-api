import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

describe('Project Manager - integração com o MongoDB', () => {
  let app: INestApplication<App> | undefined;
  let api: ReturnType<typeof request>;

  const suffix = randomUUID();

  const email = 'ana-' + suffix + '@example.com';
  const secondEmail = 'bia-' + suffix + '@example.com';

  const unknown = '000000000000000000000000';
  const photoUrl = 'https://example.com/ana.png';

  const testDatabase = 'project_manager_test';

  let creator: string;
  let participant: string;

  beforeAll(async () => {
    const url = new URL(
      process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/project_manager',
    );

    url.pathname = '/' + testDatabase;

    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        getOrThrow: () => url.toString(),
      })
      .compile();

    app = fixture.createNestApplication();

    await app.init();

    const connection = app.get<Connection>(getConnectionToken());

    expect(connection.name).toBe(testDatabase);

    api = request(app.getHttpServer());

    const a = await api
      .post('/users')
      .send({
        name: 'Ana',
        email,
        photoUrl,
      })
      .expect(201);

    const b = await api
      .post('/users')
      .send({
        name: 'Bia',
        email: secondEmail,
      })
      .expect(201);

    creator = (a.body as { _id: string })._id;

    participant = (b.body as { _id: string })._id;
  });

  afterAll(async () => {
    if (!app) return;

    try {
      const connection = app.get<Connection>(getConnectionToken());

      if (connection.name === testDatabase && connection.db) {
        const users = connection.db.collection('users');

        const ids = await users.distinct('_id', {
          email: {
            $in: [email, secondEmail],
          },
        });

        await connection.db.collection('tasks').deleteMany({
          createdBy: { $in: ids },
        });

        await users.deleteMany({
          _id: { $in: ids },
        });
      }
    } finally {
      await app.close();
    }
  });

  const validTask = () => ({
    title: 'Revisar relatório',
    description: 'Conferir as datas',
    createdBy: creator,
    participants: [creator, participant],
    priority: 'High',
    status: 'To Do',
    progress: 0,
    startDate: '2027-01-10',
    endDate: '2027-01-15',
  });

  it('retorna o status da API', async () => {
    await api.get('/').expect(200).expect({
      name: 'Project Manager API',
      status: 'ok',
    });
  });

  describe('Usuarios', () => {
    it('lista, consulta e atualiza usuários', async () => {
      const list = await api.get('/users').expect(200);

      expect(list.body).toContainEqual(
        expect.objectContaining({
          _id: creator,
          photoUrl,
        }),
      );

      const read = await api.get('/users/' + creator).expect(200);

      expect(read.body).toMatchObject({
        email,
        name: 'Ana',
      });

      const updated = await api
        .patch('/users/' + participant)
        .send({
          name: 'Beatriz',
        })
        .expect(200);

      expect(updated.body).toMatchObject({
        name: 'Beatriz',
        email: secondEmail,
      });
    });

    it('impede e-mail duplicado no cadastro e na edição', async () => {
      await api
        .post('/users')
        .send({
          name: 'Teste',
          email: email.toUpperCase(),
        })
        .expect(409);

      await api
        .patch('/users/' + participant)
        .send({ email })
        .expect(409);
    });

    it('rejeita os campos inválidos antes da gravação', async () => {
      await api
        .post('/users')
        .send({
          name: '   ',
          email,
        })
        .expect(400);

      await api
        .post('/users')
        .send({
          name: 'Bia',
          email: 'invalido',
        })
        .expect(400);

      await api
        .patch('/users/' + creator)
        .send({ name: null })
        .expect(400);

      await api
        .patch('/users/' + creator)
        .send({})
        .expect(400);

      await api
        .patch('/users/' + creator)
        .send({ admin: true })
        .expect(400);

      await api
        .patch('/users/' + creator)
        .send({ photoUrl: 'lixo' })
        .expect(400);
    });

    it('diferencia IDs inválidos de registros inexistentes', async () => {
      await api.get('/users/abc').expect(400);

      await api.get('/users/' + unknown).expect(404);

      await api
        .patch('/users/' + unknown)
        .send({ name: 'Outro' })
        .expect(404);
    });
  });

  describe('Tarefas', () => {
    it('permite reenviar no PATCH as datas recebidas no GET', async () => {
      const dates = { startDate: '2028-02-29', endDate: '2028-03-01' };
      const created = await api
        .post('/tasks')
        .send({ ...validTask(), ...dates })
        .expect(201);

      const { _id } = created.body as { _id: string };
      const path = '/tasks/' + _id;
      expect(created.body).toMatchObject(dates);

      const list = await api.get('/tasks').expect(200);
      expect(list.body).toContainEqual(
        expect.objectContaining({ _id, ...dates }),
      );

      const read = await api.get(path).expect(200);
      expect(read.body).toMatchObject(dates);
      const { startDate, endDate } = read.body as typeof dates;

      const updated = await api
        .patch(path)
        .send({ startDate, endDate })
        .expect(200);

      expect(updated.body).toMatchObject(dates);
      await api.delete(path).expect(204);
    });
    it('diferencia ID de tarefa inválido de um ID que não existe', async () => {
      await api.get('/tasks/abc').expect(400);

      await api
        .patch('/tasks/' + unknown)
        .send({ title: 'Outra' })
        .expect(404);

      await api.get('/tasks/' + unknown).expect(404);

      await api.delete('/tasks/' + unknown).expect(404);
    });

    it('cria, lista, altera e exclui uma tarefa, incluindo as três colunas', async () => {
      const created = await api.post('/tasks').send(validTask()).expect(201);

      const id = (created.body as { _id: string })._id;

      const path = '/tasks/' + id;

      expect(created.body).toMatchObject({
        createdBy: { _id: creator },
        status: 'To Do',
        progress: 0,
        createdAt: expect.any(String),
        participants: [
          expect.objectContaining({
            _id: creator,
            photoUrl,
          }),
          expect.objectContaining({
            _id: participant,
          }),
        ],
      });

      const list = await api.get('/tasks').expect(200);

      expect(list.body).toContainEqual(expect.objectContaining({ _id: id }));

      await api
        .patch(path)
        .send({
          title: 'Texto revisado',
          priority: 'Medium',
        })
        .expect(200);

      await api
        .patch(path + '/status')
        .send({ status: 'In Progress' })
        .expect(200);

      await api
        .patch(path + '/progress')
        .send({ progress: 35 })
        .expect(200);

      await api
        .patch(path + '/participants')
        .send({ participants: [participant] })
        .expect(200);

      const read = await api.get(path).expect(200);

      expect(read.body).toMatchObject({
        status: 'In Progress',
        progress: 35,
        title: 'Texto revisado',
        priority: 'Medium',
        participants: [
          expect.objectContaining({
            _id: participant,
          }),
        ],
      });

      const done = await api
        .patch(path)
        .send({
          status: 'Done',
          progress: 100,
        })
        .expect(200);

      expect(done.body).toMatchObject({
        status: 'Done',
        progress: 100,
      });

      await api.delete(path).expect(204);

      await api.get(path).expect(404);
    });

    it.each([
      ['título vazio', { title: '   ' }],
      ['status desconhecido', { status: 'Waiting' }],
      ['prioridade inválida', { priority: 'Urgent' }],
      ['progresso negativo', { progress: -1 }],
      ['progresso maior que 100', { progress: 101 }],
      ['progresso como texto', { progress: '40' }],
      ['criador ausente', { createdBy: undefined }],
      ['nenhum participante', { participants: [] }],
      ['data inexistente', { startDate: '2027-02-30' }],
      ['datas invertidas', { endDate: '2027-01-09' }],
      ['campo fora do DTO', { extra: 'indesejado' }],
    ])('rejeita %s na criação', async (_name, change) => {
      await api
        .post('/tasks')
        .send({
          ...validTask(),
          ...change,
        })
        .expect(400);
    });

    it('exige usuários cadastrados e participantes distintos', async () => {
      await api
        .post('/tasks')
        .send({
          ...validTask(),
          createdBy: unknown,
        })
        .expect(404);

      await api
        .post('/tasks')
        .send({
          ...validTask(),
          participants: [unknown],
        })
        .expect(404);

      await api
        .post('/tasks')
        .send({
          ...validTask(),
          participants: [creator, creator],
        })
        .expect(400);
    });

    it('preserva o registro quando uma alteração é inválida', async () => {
      const result = await api.post('/tasks').send(validTask()).expect(201);

      const path = '/tasks/' + (result.body as { _id: string })._id;

      await api.patch(path).send({ endDate: '2027-01-08' }).expect(400);

      await api.patch(path).send({ createdBy: participant }).expect(400);

      await api.patch(path).send({ title: null }).expect(400);

      await api.patch(path).send({ progress: -1 }).expect(400);

      await api.patch(path).send({}).expect(400);

      await api
        .patch(path + '/status')
        .send({ status: 'Canceled' })
        .expect(400);

      await api
        .patch(path + '/progress')
        .send({ progress: 101 })
        .expect(400);

      await api
        .patch(path + '/progress')
        .send({ progress: null })
        .expect(400);

      await api
        .patch(path + '/participants')
        .send({ participants: [] })
        .expect(400);

      await api
        .patch(path + '/participants')
        .send({ participants: [unknown] })
        .expect(404);

      const unchanged = await api.get(path).expect(200);

      expect(unchanged.body).toMatchObject({
        createdBy: { _id: creator },
        status: 'To Do',
        progress: 0,
        endDate: '2027-01-15',
        title: 'Revisar relatório',
      });

      await api.delete(path).expect(204);
    });
  });
});
