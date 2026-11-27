import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  assertCurrency,
  assertDescription,
  assertName,
  assertPriceMinor,
} from '../domain/item.rules.js';
import { CATALOG_REPOSITORY, type CatalogItem, type CatalogRepository, type NewCatalogItem } from './catalog.repository.js';
import { rethrowDomainError } from './rethrow-domain-error.js';

@Injectable()
export class CreateItem {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repository: CatalogRepository,
  ) {}

  async run(input: NewCatalogItem): Promise<CatalogItem> {
    try {
      assertName(input.name);
      assertDescription(input.description);
      assertCurrency(input.currency);
      assertPriceMinor(input.priceMinor);
    } catch (error) {
      rethrowDomainError(error);
    }

    return await this.repository.insert({
      ...input,
      id: input.id ?? randomUUID(),
      name: input.name.trim(),
      description: input.description ?? null,
    });
  }
}
