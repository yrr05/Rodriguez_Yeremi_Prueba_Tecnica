import { Inject, Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';

import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import { requireTenant } from '../../shared/require-tenant';
import type { UpdateProjectInput } from '../inputTypes/update-project.input';

@Injectable()
export class UpdateProjectService {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async run(tenantId: string | undefined, input: UpdateProjectInput): Promise<string> {
    const tenant = requireTenant(tenantId);
    const { id, title, description, status, priority } = input;
    const changes = {
      ...(title === undefined ? {} : { title }),
      ...(description === undefined ? {} : { description }),
      ...(status === undefined ? {} : { status }),
      ...(priority === undefined ? {} : { priority }),
    };

    if (Object.keys(changes).length === 0) {
      throw new GraphQLError('Indica al menos un campo para actualizar el proyecto.', {
        extensions: { code: 'VALIDATION_ERROR' },
      });
    }

    if (!(await this.repository.update(id, tenant, changes))) {
      throw new GraphQLError('Proyecto no encontrado.', {
        extensions: { code: 'PROJECT_NOT_FOUND' },
      });
    }

    return id;
  }
}
