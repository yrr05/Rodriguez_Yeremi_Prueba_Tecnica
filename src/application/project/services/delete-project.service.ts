import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import { PROJECT_ARCHIVE_UNIT_OF_WORK } from '../../../domain/project/project-archive.unit-of-work';
import type { ProjectArchiveUnitOfWork } from '../../../domain/project/project-archive.unit-of-work';

@Injectable()
export class DeleteProjectService {
  constructor(
    @Inject(PROJECT_ARCHIVE_UNIT_OF_WORK)
    private readonly archiveUnitOfWork: ProjectArchiveUnitOfWork,
  ) {}

  async run(tenantId: string | undefined, id: string): Promise<string> {
    if (!tenantId || !isUUID(tenantId)) {
      throw new GraphQLError(
        'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
        { extensions: { code: 'TENANT_REQUIRED' } },
      );
    }

    return this.archiveUnitOfWork.run(async (transaction) => {
      const project = await transaction.findActiveProject(id, tenantId);
      if (!project) {
        throw new GraphQLError('No se encontró el proyecto para este tenant.', {
          extensions: { code: 'PROJECT_NOT_FOUND' },
        });
      }

      const archivedAt = new Date();
      const projectArchived = await transaction.archiveProject(id, tenantId, archivedAt);
      if (!projectArchived) {
        throw new GraphQLError('No se encontró el proyecto para este tenant.', {
          extensions: { code: 'PROJECT_NOT_FOUND' },
        });
      }

      await transaction.archiveActivePhases(id, tenantId, archivedAt);
      return id;
    });
  }
}
