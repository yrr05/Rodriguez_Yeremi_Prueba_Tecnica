import { Args, Context, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { FindPhasesArgs } from '../../../application/phase/inputTypes/find-phases.args';
import { UpdatePhaseInput } from '../../../application/phase/inputTypes/update-phase.input';
import { PhaseObjectType } from '../../../application/phase/objectTypes/phase.object-type';
import { PhasePageObjectType } from '../../../application/phase/objectTypes/phase-page.object-type';
import { DeletePhaseService } from '../../../application/phase/services/delete-phase.service';
import { FindPhaseService } from '../../../application/phase/services/find-phase.service';
import { FindPhasesService } from '../../../application/phase/services/find-phases.service';
import { UpdatePhaseService } from '../../../application/phase/services/update-phase.service';

import { CreatePhaseInput } from '../../../application/phase/inputTypes/create-phase.input';
import { CreatePhaseService } from '../../../application/phase/services/create-phase.service';

interface PhaseGraphQLContext {
  req: Request;
}

@Resolver()
export class PhaseResolver {
  constructor(
    private readonly createPhaseService: CreatePhaseService,
    private readonly findPhaseService: FindPhaseService,
    private readonly findPhasesService: FindPhasesService,
    private readonly updatePhaseService: UpdatePhaseService,
    private readonly deletePhaseService: DeletePhaseService,
  ) {}

  @Query(() => PhaseObjectType)
  phase(
    @Args('id', { type: () => ID }) id: string,
    @Context() context: PhaseGraphQLContext,
  ) {
    return this.findPhaseService.run(this.tenant(context), id);
  }

  @Query(() => PhasePageObjectType)
  phases(
    @Args() args: FindPhasesArgs,
    @Context() context: PhaseGraphQLContext,
  ) {
    return this.findPhasesService.run(this.tenant(context), args);
  }

  @Mutation(() => ID)
  updatePhase(
    @Args('input') input: UpdatePhaseInput,
    @Context() context: PhaseGraphQLContext,
  ) {
    return this.updatePhaseService.run(this.tenant(context), input);
  }

  @Mutation(() => ID)
  deletePhase(
    @Args('id', { type: () => ID }) id: string,
    @Context() context: PhaseGraphQLContext,
  ) {
    return this.deletePhaseService.run(this.tenant(context), id);
  }

  @Mutation(() => ID, { name: 'createPhase' })
  createPhase(
    @Args('input') input: CreatePhaseInput,
    @Context() context: PhaseGraphQLContext,
  ) {
    return this.createPhaseService.run(this.tenant(context), input);
  }

  private tenant(context: PhaseGraphQLContext): string | undefined {
    const header = context.req.headers['x-tenant-id'];
    return typeof header === 'string' ? header : undefined;
  }
}
