import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  assertCurrency,
  assertDescription,
  assertName,
  assertPriceMinor,
} from '../domain/item.rules.js';
import { CATALOG_REPOSITORY } from './catalog.repository.js';
import type { CatalogItem, CatalogItemChanges, CatalogRepository } from './catalog.repository.js';
import { rethrowDomainError } from './rethrow-domain-error.js';

@Injectable()
export class UpdateItem {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repository: CatalogRepository,
  ) {}

  async run(id: string, expectedVersion: number, changes: CatalogItemChanges): Promise<CatalogItem> {
    try {
      if (changes.name !== undefined) assertName(changes.name);
      if (changes.description !== undefined) assertDescription(changes.description);
      if (changes.currency !== undefined) assertCurrency(changes.currency);
      if (changes.priceMinor !== undefined) assertPriceMinor(changes.priceMinor);
    } catch (error) {
      rethrowDomainError(error);
    }

    const normalized: CatalogItemChanges =
      changes.name === undefined ? changes : { ...changes, name: changes.name.trim() };
    const updated = await this.repository.update(id, expectedVersion, normalized);
    if (updated) return updated;

    const existing = await this.repository.findById(id);
    if (!existing) throw new NotFoundException('Menu item not found');
    throw new ConflictException('Menu item version conflict');
  }
}
