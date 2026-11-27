import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CATALOG_REPOSITORY } from './catalog.repository.js';
import type {
  CatalogItemDetail,
  CatalogRepository,
} from './catalog.repository.js';

@Injectable()
export class GetItem {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly repository: CatalogRepository,
  ) {}

  async run(id: string): Promise<CatalogItemDetail> {
    const item = await this.repository.findDetailById(id);
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }
}
