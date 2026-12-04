import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PhaseEntity } from '../../phase/entities/phase.entity';

import type {
  Project,
  ProjectFilters,
  ProjectPage,
} from '../../../domain/project/project.model';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import { ProjectEntity } from '../entities/project.entity';

@Injectable()
export class TypeOrmProjectRepository implements ProjectRepository {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projects: Repository<ProjectEntity>,
  ) {}

  async create(project: Project): Promise<Project> {
    return this.projects.save(project);
  }

  async findById(id: string, tenantId: string): Promise<Project | null> {
    return this.projects
      .createQueryBuilder('project')
      .where('project.id = :id', { id })
      .andWhere('project.tenantId = :tenantId', { tenantId })
      .andWhere('project.deletedAt IS NULL')
      .getOne();
  }

  async findDetails(id: string, tenantId: string): Promise<Project | null> {
    return this.projects
      .createQueryBuilder('project')
      .leftJoinAndMapMany(
        'project.phases',
        PhaseEntity,
        'phase',
        'phase.projectId = project.id AND phase.tenantId = project.tenantId AND phase.deletedAt IS NULL',
      )
      .where('project.id = :id', { id })
      .andWhere('project.tenantId = :tenantId', { tenantId })
      .andWhere('project.deletedAt IS NULL')
      .orderBy('phase.order', 'ASC')
      .addOrderBy('phase.createdAt', 'ASC')
      .getOne();
  }

  async update(
    id: string,
    tenantId: string,
    changes: Partial<Pick<Project, 'title' | 'description' | 'status' | 'priority'>>,
  ): Promise<boolean> {
    const result = await this.projects.update({ id, tenantId, deletedAt: IsNull() }, changes);
    return result.affected === 1;
  }

  async findPage(
    tenantId: string,
    filters: ProjectFilters,
  ): Promise<ProjectPage> {
    const query = this.projects
      .createQueryBuilder('project')
      .where('project.tenantId = :tenantId', { tenantId })
      .andWhere('project.deletedAt IS NULL');

    if (filters.status) {
      query.andWhere('project.status = :status', {
        status: filters.status,
      });
    }

    if (filters.priority) {
      query.andWhere('project.priority = :priority', {
        priority: filters.priority,
      });
    }

    if (filters.search) {
      query.andWhere('project.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    const count = await query.clone().getCount();

    const data = await query
      .orderBy('project.createdAt', 'DESC')
      .take(filters.limit)
      .skip(filters.skip)
      .getMany();

    return { data, count };
  }
}
