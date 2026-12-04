import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { ExpressContextFunctionArgument } from '@as-integrations/express5';
import { PhaseModule } from './infrastructure/phase/phase.module';
import { ProjectModule } from './infrastructure/project/project.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // Configuración de la conexión a la base de datos
        type: 'postgres',
        retryAttempts: 3,
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.getOrThrow<string>('DB_PORT')),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_DATABASE'),

        autoLoadEntities: true,

        // Adecuado para esta prueba local; desactivado en producción.
        synchronize: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),

    // Configuración de GraphQL Apollo Server con NestJS sirve para exponer un endpoint GraphQL en la ruta /graphql
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      graphiql: process.env.NODE_ENV !== 'production',
      // Nest permite exponer req y res en el contexto de GraphQL para que puedan usarse desde los resolvers
      context: ({ req, res }: ExpressContextFunctionArgument) => ({ req, res }),
    }),
    ProjectModule,
          PhaseModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
