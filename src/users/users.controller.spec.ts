import { Test } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;

  const usersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    controller = module.get(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should list users', async () => {
    usersService.findAll.mockResolvedValue([]);

    expect(await controller.findAll()).toEqual([]);
  });
  describe('findOne', () => {
    it('should return a user by id', async () => {
      const id = '507f1f77bcf86cd799439011';

      const user = {
        _id: id,
        name: 'Leandro Silva',
        email: 'leandro@example.com',
      };

      usersService.findOne.mockResolvedValue(user);

      const result = await controller.findOne({ id });

      expect(result).toEqual(user);
      expect(usersService.findOne).toHaveBeenCalledWith(id);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const id = '507f1f77bcf86cd799439011';

      const updateUserDto = {
        name: 'Leandro Santos',
      };

      const updatedUser = {
        _id: id,
        name: 'Leandro Santos',
        email: 'leandro@example.com',
      };

      usersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update({ id }, updateUserDto);

      expect(result).toEqual(updatedUser);

      expect(usersService.update).toHaveBeenCalledWith(id, updateUserDto);
    });
  });
});
