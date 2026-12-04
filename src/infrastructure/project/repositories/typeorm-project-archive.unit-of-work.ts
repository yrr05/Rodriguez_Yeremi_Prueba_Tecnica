import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull } from 'typeorm';

import type {
  ProjectArchiveTransaction,
  ProjectArchiveUnitOfWork,
} from '../../../domain/project/project-archive.unit-of-work';
import { PhaseEntity } from '../../phase/entities/phase.entity';
import { ProjectEntity } from '../entities/project.entity';

@Injectable()
export class TypeOrmProjectArchiveUnitOfWork implements ProjectArchiveUnitOfWork {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  run<T>(operation: (transaction: ProjectArchiveTransaction) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      const transaction: ProjectArchiveTransaction = {
        findActiveProject: async (id, tenantId) =>
          manager.getRepository(ProjectEntity).findOne({
            where: { id, tenantId, deletedAt: IsNull() },
          }),
        archiveProject: async (id, tenantId, archivedAt) => {
          const result = await manager.getRepository(ProjectEntity).update(
            { id, tenantId, deletedAt: IsNull() },
            { deletedAt: archivedAt, updatedAt: archivedAt },
          );
          return result.affected === 1;
        },
        archiveActivePhases: async (projectId, tenantId, archivedAt) => {
          await manager.getRepository(PhaseEntity).update(
            { projectId, tenantId, deletedAt: IsNull() },
            { deletedAt: archivedAt, updatedAt: archivedAt },
          );
        },
      };

      return operation(transaction);
    });
  }
}
