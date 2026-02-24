import { PipeTransform, BadRequestException } from '@nestjs/common';
import { ZodSchema } from 'zod';

/**
 * A NestJS pipe that validates request bodies using a Zod schema.
 *
 * Why Zod over class-validator?
 *  - Schemas are plain objects, easier to share with frontend
 *  - Inference: TypeScript types are derived from the schema automatically
 *  - No decorators needed on DTO classes
 *
 * Usage: @UsePipes(new ZodValidationPipe(MySchema))
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: result.error.flatten().fieldErrors,
      });
    }

    return result.data;
  }
}
