import type { Phase, PhaseFilters, PhasePage } from './phase.model';

export const PHASE_REPOSITORY = Symbol('PHASE_REPOSITORY');

export interface PhaseRepository {
  create(phase: Phase): Promise<Phase>;
  findPage(tenantId: string, filters: PhaseFilters): Promise<PhasePage>;
  findById(id: string, tenantId: string): Promise<Phase | null>;
  update(phase: Phase): Promise<Phase>;
  softDelete(id: string, tenantId: string): Promise<void>;
}
