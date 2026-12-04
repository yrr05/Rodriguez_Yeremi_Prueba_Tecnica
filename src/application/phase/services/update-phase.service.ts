import { Inject, Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';

import { PHASE_REPOSITORY } from '../../../domain/phase/phase.repository';
import type { PhaseRepository } from '../../../domain/phase/phase.repository';
import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import { requireTenant } from '../../shared/require-tenant';
import type { UpdatePhaseInput } from '../inputTypes/update-phase.input';

@Injectable()
export class UpdatePhaseService {
  constructor(
    @Inject(PHASE_REPOSITORY)
    private readonly phases: PhaseRepository,
    @Inject(PROJECT_REPOSITORY)
    private readonly projects: ProjectRepository,
  ) {}

  async run(tenantId: string | undefined, input: UpdatePhaseInput): Promise<string> {
    const tenant = requireTenant(tenantId);
    const { id, title, order, status, projectId } = input;
    const phase = await this.phases.findById(id, tenant);
    if (!phase) throw this.notFound();

    if (projectId !== undefined && projectId !== phase.projectId) {
      if (!(await this.projects.findById(projectId, tenant))) {
        throw new GraphQLError('El proyecto de destino no está disponible.', {
          extensions: { code: 'PROJECT_NOT_AVAILABLE' },
        });
      }
    }

    const changes = {
      ...(title === undefined ? {} : { title }),
      ...(order === undefined ? {} : { order }),
      ...(status === undefined ? {} : { status }),
      ...(projectId === undefined ? {} : { projectId }),
    };

    if (Object.keys(changes).length === 0) {
      throw new GraphQLError('Indica al menos un campo para actualizar la fase.', {
        extensions: { code: 'VALIDATION_ERROR' },
      });
    }

    if (!(await this.phases.update(id, tenant, changes))) throw this.notFound();
    return id;
  }

  private notFound() {
    return new GraphQLError('Fase no encontrada.', {
      extensions: { code: 'PHASE_NOT_FOUND' },
    });
  }
}
