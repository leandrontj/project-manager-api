import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { User } from './schemas/user.schema';

describe('UsersService', () => {
  let service: UsersService;

  const userModel = {
    create: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(User.name),
          useValue: userModel,
        },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('should create a user', async () => {
    const user = {
      name: 'Leandro Silva',
      email: 'leandro@example.com',
    };

    userModel.create.mockResolvedValue(user);

    const result = await service.create(user);

    expect(result).toEqual(user);
    expect(userModel.create).toHaveBeenCalledWith(user);
  });

  it('should return all users', async () => {
    userModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([]),
    });

    expect(await service.findAll()).toEqual([]);
  });
});
