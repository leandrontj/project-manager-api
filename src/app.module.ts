import { Logger, Module, ValidationPipe } from '@nestjs/common';
import { TasksModule } from './tasks/tasks.module';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { AppController } from './app.controller';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_URI'),

        onConnectionCreate: (connection: Connection) => {
          connection.once('open', () => {
            Logger.log(
              `Connected to MongoDB database: ${connection.name}`,
              'Database',
            );
          });

          return connection;
        },
      }),
    }),

    UsersModule,
    TasksModule,
  ],

  controllers: [AppController],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
  ],
})
export class AppModule {}
