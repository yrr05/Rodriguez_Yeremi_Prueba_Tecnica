import { Args, Context, ID, Mutation, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';

import { CreatePhaseInput } from '../../../application/phase/inputTypes/create-phase.input';
import { CreatePhaseService } from '../../../application/phase/services/create-phase.service';

interface PhaseGraphQLContext {
  req: Request;
}

@Resolver()
export class PhaseResolver {
  constructor(private readonly createPhaseService: CreatePhaseService) {}

  @Mutation(() => ID, { name: 'createPhase' })
  createPhase(
    @Args('input') input: CreatePhaseInput,
    @Context() context: PhaseGraphQLContext,
  ) {
    const header = context.req.headers['x-tenant-id'];
    const tenantId = typeof header === 'string' ? header : undefined;

    return this.createPhaseService.run(tenantId, input);
  }
}
