import { BadRequestException } from '@nestjs/common';
import { InvalidItemError } from '../domain/item.rules.js';

export function rethrowDomainError(error: unknown): never {
  if (error instanceof InvalidItemError) {
    throw new BadRequestException(error.message);
  }
  throw error;
}
