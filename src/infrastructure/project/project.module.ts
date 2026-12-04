import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PROJECT_REPOSITORY } from '../../domain/project/project.repository';
import { PROJECT_ARCHIVE_UNIT_OF_WORK } from '../../domain/project/project-archive.unit-of-work';
import { CreateProjectService } from '../../application/project/services/create-project.service';
import { DeleteProjectService } from '../../application/project/services/delete-project.service';
import { FindProjectService } from '../../application/project/services/find-project.service';
import { FindProjectsService } from '../../application/project/services/find-projects.service';
import { UpdateProjectService } from '../../application/project/services/update-project.service';
import { ProjectEntity } from './entities/project.entity';
import { TypeOrmProjectRepository } from './repositories/typeorm-project.repository';
import { TypeOrmProjectArchiveUnitOfWork } from './repositories/typeorm-project-archive.unit-of-work';
import { ProjectResolver } from './resolvers/project.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([ProjectEntity])],
  providers: [
    ProjectResolver,
    CreateProjectService,
    UpdateProjectService,
    DeleteProjectService,
    FindProjectService,
    FindProjectsService,
    {
      provide: PROJECT_REPOSITORY,
      useClass: TypeOrmProjectRepository,
    },
    {
      provide: PROJECT_ARCHIVE_UNIT_OF_WORK,
      useClass: TypeOrmProjectArchiveUnitOfWork,
    },
  ],
  exports: [PROJECT_REPOSITORY],
})
export class ProjectModule {}
