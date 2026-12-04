import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import '../../application/phase/objectTypes/phase.graphql-enums';
import { CreatePhaseService } from '../../application/phase/services/create-phase.service';
import { DeletePhaseService } from '../../application/phase/services/delete-phase.service';
import { FindPhaseService } from '../../application/phase/services/find-phase.service';
import { FindPhasesService } from '../../application/phase/services/find-phases.service';
import { UpdatePhaseService } from '../../application/phase/services/update-phase.service';
import { PHASE_REPOSITORY } from '../../domain/phase/phase.repository';
import { PhaseEntity } from './entities/phase.entity';
import { TypeOrmPhaseRepository } from './repositories/typeorm-phase.repository';
import { PhaseResolver } from './resolvers/phase.resolver';
import { ProjectModule } from '../project/project.module';

@Module({
  imports: [TypeOrmModule.forFeature([PhaseEntity]), ProjectModule],
  providers: [
    PhaseResolver,
    CreatePhaseService,
    DeletePhaseService,
    FindPhaseService,
    FindPhasesService,
    UpdatePhaseService,
    {
      provide: PHASE_REPOSITORY,
      useClass: TypeOrmPhaseRepository,
    },
  ],
})
export class PhaseModule {}
