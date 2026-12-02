import {
  ProjectPriority,
  ProjectStatus,
} from './project.enums';

export interface Project {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  createdAt: Date;
  updatedAt: Date;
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