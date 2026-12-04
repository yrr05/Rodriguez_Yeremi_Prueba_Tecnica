import {
  ProjectPriority,
  ProjectStatus,
} from './project.enums';

import type { Phase } from '../phase/phase.model';

export interface Project {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  createdAt: Date;
  updatedAt: Date;
  phases?: Phase[];
}

export interface ProjectFilters {
  status?: ProjectStatus;
  priority?: ProjectPriority;
  search?: string;
  limit: number;
  skip: number;
}

export interface ProjectPage {
  data: Project[];
  count: number;
}