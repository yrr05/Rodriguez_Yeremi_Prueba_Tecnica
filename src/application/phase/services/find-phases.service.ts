import { Inject, Injectable } from '@nestjs/common';

import { PHASE_REPOSITORY } from '../../../domain/phase/phase.repository';
import type { PhaseRepository } from '../../../domain/phase/phase.repository';
import { requireTenant } from '../../shared/require-tenant';
import type { FindPhasesArgs } from '../inputTypes/find-phases.args';

@Injectable()
export class FindPhasesService {
  constructor(
    @Inject(PHASE_REPOSITORY)
    private readonly repository: PhaseRepository,
  ) {}

  run(tenantId: string | undefined, args: FindPhasesArgs) {
    return this.repository.findPage(requireTenant(tenantId), {
      projectId: args.projectId ?? undefined,
      status: args.status ?? undefined,
      limit: args.limit ?? 10,
      skip: args.skip ?? 0,
    });
  }
}
