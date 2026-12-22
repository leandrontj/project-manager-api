import { IsMongoId } from 'class-validator';

export class IdParamDto {
  @IsMongoId({
    message: 'Identificador inválido. Use um _id do MongoDB.',
  })
  id!: string;
}
