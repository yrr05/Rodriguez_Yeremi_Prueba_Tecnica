import type { PhaseStatus } from './phase.enums';

export interface Phase {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  order: number;
  status: PhaseStatus;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface PhaseFilters {
  projectId?: string;
  status?: PhaseStatus;
  limit: number;
  skip: number;
}

export interface PhasePage {
  data: Phase[];
  count: number;
}
