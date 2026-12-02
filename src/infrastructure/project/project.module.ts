import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PROJECT_REPOSITORY } from '../../domain/project/project.repository';
import { CreateProjectService } from '../../application/project/services/create-project.service';
import { FindProjectService } from '../../application/project/services/find-project.service';
import { FindProjectsService } from '../../application/project/services/find-projects.service';
import { ProjectEntity } from './entities/project.entity';
import { TypeOrmProjectRepository } from './repositories/typeorm-project.repository';
import { ProjectResolver } from './resolvers/project.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([ProjectEntity])],
  providers: [
    ProjectResolver,
    CreateProjectService,
    FindProjectService,
    FindProjectsService,
    {
      provide: PROJECT_REPOSITORY,
      useClass: TypeOrmProjectRepository,
    },
  ],
  exports: [PROJECT_REPOSITORY],
})
export class ProjectModule {}
