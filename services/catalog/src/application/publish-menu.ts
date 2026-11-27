import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CATALOG_REPOSITORY } from './catalog.repository.js';
import type { CatalogItem, CatalogRepository } from './catalog.repository.js';

@Injectable()
export class PublishMenu {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repository: CatalogRepository,
  ) {}

  async run(id: string, expectedVersion: number, published: boolean): Promise<CatalogItem> {
    const updated = await this.repository.setPublished(id, expectedVersion, published);
    if (updated) return updated;

    const existing = await this.repository.findById(id);
    if (!existing) throw new NotFoundException('Menu item not found');
    throw new ConflictException('Menu item version conflict');
  }
}
