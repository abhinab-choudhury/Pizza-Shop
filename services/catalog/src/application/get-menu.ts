import { Inject, Injectable } from '@nestjs/common';
import { CATALOG_REPOSITORY, type CatalogItem, type CatalogRepository } from './catalog.repository.js';

@Injectable()
export class GetMenu {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repository: CatalogRepository,
  ) {}

  run(brandId: string): Promise<CatalogItem[]> {
    return this.repository.listByBrand(brandId);
  }
}
