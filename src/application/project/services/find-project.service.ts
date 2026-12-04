import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import type { Project } from '../../../domain/project/project.model';

@Injectable()
export class FindProjectService {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly projectRepository: ProjectRepository,
  ) {}

  async run(tenantId: string | undefined, id: string): Promise<Project> {
    if (!tenantId || !isUUID(tenantId)) {
      throw new GraphQLError(
        'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
        { extensions: { code: 'TENANT_REQUIRED' } },
      );
    }

    const project = isUUID(id) ? await this.projectRepository.findDetails(id, tenantId) : null;

    if (!project) {
      throw new GraphQLError('Proyecto no encontrado.', {
        extensions: { code: 'PROJECT_NOT_FOUND' },
      });
    }

    return project;
  }
}
