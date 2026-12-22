import { IsEmail, IsOptional, IsString, IsUrl, Matches } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @Matches(/\S/, {
    message: 'O nome é obrigatório.',
  })
  name!: string;

  @IsEmail(
    {},
    {
      message: 'Informe um e-mail válido.',
    },
  )
  email!: string;

  @IsOptional()
  @IsUrl(
    {
      protocols: ['http', 'https'],
      require_protocol: true,
    },
    {
      message: 'Informe uma URL de foto válida.',
    },
  )
  photoUrl?: string;
}
