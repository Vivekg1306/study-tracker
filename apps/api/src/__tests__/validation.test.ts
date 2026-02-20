import { describe, it, expect } from '@jest/globals';
import { z } from 'zod';

describe('API Validation', () => {
  it('should validate session creation', () => {
    const schema = z.object({
      skillId: z.string().uuid(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      duration_minutes: z.number().int().min(1).max(1440),
    });

    const validData = {
      skillId: '123e4567-e89b-12d3-a456-426614174000',
      date: '2024-01-15',
      duration_minutes: 60,
    };

    const result = schema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should reject invalid duration', () => {
    const schema = z.object({
      duration_minutes: z.number().int().min(1).max(1440),
    });

    const invalidData = { duration_minutes: 1500 };
    const result = schema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should reject invalid date format', () => {
    const schema = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    });

    const invalidData = { date: '01/15/2024' };
    const result = schema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should validate topic completion data', () => {
    const schema = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      duration_minutes: z.number().int().min(1).max(1440).optional(),
      note: z.string().optional(),
    });

    const validData1 = {
      date: '2024-01-15',
      duration_minutes: 90,
      note: 'Completed OOP chapter',
    };

    const validData2 = {}; // All optional

    expect(schema.safeParse(validData1).success).toBe(true);
    expect(schema.safeParse(validData2).success).toBe(true);
  });
});


