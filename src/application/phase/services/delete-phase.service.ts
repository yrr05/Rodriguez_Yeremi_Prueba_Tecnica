import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import { PHASE_REPOSITORY } from '../../../domain/phase/phase.repository';
import type { PhaseRepository } from '../../../domain/phase/phase.repository';
import { requireTenant } from '../../shared/require-tenant';

@Injectable()
export class DeletePhaseService {
  constructor(
    @Inject(PHASE_REPOSITORY)
    private readonly repository: PhaseRepository,
  ) {}

  async run(tenantId: string | undefined, id: string): Promise<string> {
    const tenant = requireTenant(tenantId);
    if (!isUUID(id) || !(await this.repository.softDelete(id, tenant))) {
      throw new GraphQLError('Fase no encontrada.', {
        extensions: { code: 'PHASE_NOT_FOUND' },
      });
    }

    return id;
  }
}
