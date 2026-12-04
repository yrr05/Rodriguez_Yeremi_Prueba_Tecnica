import type { Phase, PhaseFilters, PhasePage } from './phase.model';

export const PHASE_REPOSITORY = Symbol('PHASE_REPOSITORY');

export interface PhaseRepository {
  create(phase: Phase): Promise<Phase>;
  findPage(tenantId: string, filters: PhaseFilters): Promise<PhasePage>;
  findById(id: string, tenantId: string): Promise<Phase | null>;
  update(
    id: string,
    tenantId: string,
    changes: Partial<Pick<Phase, 'title' | 'order' | 'status' | 'projectId'>>,
  ): Promise<boolean>;
  softDelete(id: string, tenantId: string): Promise<boolean>;
}
