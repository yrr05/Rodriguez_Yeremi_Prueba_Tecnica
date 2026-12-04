import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import type { CreatePhaseInput } from '../inputTypes/create-phase.input';
import { PHASE_REPOSITORY } from '../../../domain/phase/phase.repository';
import type { PhaseRepository } from '../../../domain/phase/phase.repository';
import type { Phase } from '../../../domain/phase/phase.model';
import { PhaseStatus } from '../../../domain/phase/phase.enums';
import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';

@Injectable()
export class CreatePhaseService {
  constructor(
    @Inject(PHASE_REPOSITORY)
    private readonly phaseRepository: PhaseRepository,
    @Inject(PROJECT_REPOSITORY)
    private readonly projectRepository: ProjectRepository,
  ) {}

  async run(tenantId: string | undefined, input: CreatePhaseInput): Promise<string> {
    if (!tenantId || !isUUID(tenantId)) {
      throw new GraphQLError(
        'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
        { extensions: { code: 'TENANT_REQUIRED' } },
      );
    }

    const project = await this.projectRepository.findById(input.projectId, tenantId);
    if (!project) {
      throw new GraphQLError('No se encontró el proyecto para este tenant.', {
        extensions: { code: 'PROJECT_NOT_AVAILABLE' },
      });
    }

    const now = new Date();
    const phase: Phase = {
      id: randomUUID(),
      tenantId,
      projectId: input.projectId,
      title: input.title,
      order: input.order,
      status: input.status ?? PhaseStatus.PENDING,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const createdPhase = await this.phaseRepository.create(phase);
    return createdPhase.id;
  }
}
