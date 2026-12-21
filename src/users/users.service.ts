import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { UpdateUserDto } from './dto/update-user.dto';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import { User } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async create(createUserDto: CreateUserDto) {
    try {
      const user = await this.userModel.create(createUserDto);

      return user;
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new ConflictException('Este e-mail já está cadastrado.');
      }

      throw error;
    }
  }

  async findAll() {
    return this.userModel.find().exec();
  }
  async findOne(id: string) {
    const user = await this.userModel.findById(id).exec();

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    return user;
  }
  async update(id: string, updateUserDto: UpdateUserDto) {
    if (
      updateUserDto.name === undefined &&
      updateUserDto.email === undefined &&
      updateUserDto.photoUrl === undefined
    ) {
      throw new BadRequestException(
        'Envie pelo menos um campo para atualizar.',
      );
    }

    const user = await this.findOne(id);

    if (updateUserDto.name !== undefined) {
      user.name = updateUserDto.name;
    }

    if (updateUserDto.email !== undefined) {
      user.email = updateUserDto.email;
    }

    if (updateUserDto.photoUrl !== undefined) {
      user.photoUrl = updateUserDto.photoUrl;
    }

    try {
      return await user.save();
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('Este e-mail já está cadastrado.');
      }

      throw error;
    }
  }
  async assertExist(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids.map((id) => id.toLowerCase()))];

    const count = await this.userModel
      .countDocuments({
        _id: { $in: uniqueIds },
      })
      .exec();

    if (count !== uniqueIds.length) {
      throw new NotFoundException(
        'O criador ou um participante não foi encontrado.',
      );
    }
  }
}
