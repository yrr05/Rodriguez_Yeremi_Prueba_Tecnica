import { registerEnumType } from '@nestjs/graphql';
import { PhaseStatus } from '../../../domain/phase/phase.enums';

registerEnumType(PhaseStatus, {
  name: 'PhaseStatus',
});
