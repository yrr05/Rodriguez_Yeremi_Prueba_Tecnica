import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import type { Phase, PhaseFilters, PhasePage } from '../../../domain/phase/phase.model';
import { PhaseRepository } from '../../../domain/phase/phase.repository';
import { PhaseEntity } from '../entities/phase.entity';

@Injectable()
export class TypeOrmPhaseRepository implements PhaseRepository {
  constructor(
    @InjectRepository(PhaseEntity)
    private readonly repository: Repository<PhaseEntity>,
  ) {}

  async create(phase: Phase): Promise<Phase> {
    const entity = this.repository.create(phase);
    return this.toModel(await this.repository.save(entity));
  }

  async findPage(tenantId: string, filters: PhaseFilters): Promise<PhasePage> {
    const query = this.repository
      .createQueryBuilder('phase')
      .where('phase.tenantId = :tenantId', { tenantId })
      .andWhere('phase.deletedAt IS NULL');

    if (filters.projectId) {
      query.andWhere('phase.projectId = :projectId', { projectId: filters.projectId });
    }

    if (filters.status) {
      query.andWhere('phase.status = :status', { status: filters.status });
    }

    const [entities, count] = await query
      .orderBy('phase.order', 'ASC')
      .addOrderBy('phase.createdAt', 'ASC')
      .skip(filters.skip)
      .take(filters.limit)
      .getManyAndCount();

    return { data: entities.map((entity) => this.toModel(entity)), count };
  }

  async findById(id: string, tenantId: string): Promise<Phase | null> {
    const entity = await this.repository.findOne({ where: { id, tenantId, deletedAt: IsNull() } });
    return entity ? this.toModel(entity) : null;
  }

  async update(
    id: string,
    tenantId: string,
    changes: Partial<Pick<Phase, 'title' | 'order' | 'status' | 'projectId'>>,
  ): Promise<boolean> {
    const result = await this.repository.update({ id, tenantId, deletedAt: IsNull() }, changes);
    return result.affected === 1;
  }

  async softDelete(id: string, tenantId: string): Promise<boolean> {
    const result = await this.repository.softDelete({ id, tenantId, deletedAt: IsNull() });
    return result.affected === 1;
  }

  private toModel(entity: PhaseEntity): Phase {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      projectId: entity.projectId,
      title: entity.title,
      order: entity.order,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    };
  }
}
