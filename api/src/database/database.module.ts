import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('DatabaseModule');
        return {
          uri: configService.getOrThrow<string>('database.uri'),
          connectionFactory: (connection: Connection) => {
            connection.on('connected', () => logger.log('MongoDB connected'));
            connection.on('error', (err) =>
              logger.error('MongoDB connection error', err),
            );
            return connection;
          },
        };
      },
    }),
  ],
})
export class DatabaseModule {}
