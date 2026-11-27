import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  assertName,
  assertPriceDeltaMinor,
  assertPriceMinor,
  assertSelectionBounds,
  assertUniqueNames,
} from '../domain/item.rules.js';
import { CATALOG_REPOSITORY } from './catalog.repository.js';
import type {
  CatalogItemDetail,
  CatalogRepository,
  ItemCompositionInput,
} from './catalog.repository.js';
import { rethrowDomainError } from './rethrow-domain-error.js';

@Injectable()
export class ReplaceItemComposition {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly repository: CatalogRepository,
  ) {}

  async run(
    id: string,
    expectedVersion: number,
    composition: ItemCompositionInput,
  ): Promise<CatalogItemDetail> {
    try {
      assertUniqueNames(composition.variants);
      for (const variant of composition.variants) {
        assertName(variant.name);
        assertPriceMinor(variant.priceMinor);
      }

      assertUniqueNames(composition.modifierGroups);
      for (const group of composition.modifierGroups) {
        assertName(group.name);
        assertSelectionBounds(group.minSelections, group.maxSelections);
        assertUniqueNames(group.modifiers);

        for (const modifier of group.modifiers) {
          assertName(modifier.name);
          assertPriceDeltaMinor(modifier.priceDeltaMinor);
        }
      }
    } catch (error) {
      rethrowDomainError(error);
    }

    const updated = await this.repository.replaceComposition(
      id,
      expectedVersion,
      composition,
    );
    if (updated) return updated;

    const existing = await this.repository.findById(id);
    if (!existing) throw new NotFoundException('Menu item not found');
    throw new ConflictException('Menu item version conflict');
  }
}
