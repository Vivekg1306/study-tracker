import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { computeSkillProgress } from '../services/progressService';
import { supabase } from '../lib/supabase';

// Mock Supabase
jest.mock('../lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe('computeSkillProgress', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should calculate progress with topic estimates', async () => {
    // Mock roadmaps query
    const mockFrom = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          data: [{ id: 'roadmap-1' }],
          error: null,
        }),
      }),
    });

    // Mock topics query
    const mockTopicsFrom = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        in: jest.fn().mockResolvedValue({
          data: [
            { est_minutes: 120, completed_at: null },
            { est_minutes: 180, completed_at: '2024-01-01' },
          ],
          error: null,
        }),
      }),
    });

    // Mock sessions query
    const mockSessionsFrom = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({
          data: [
            { duration_minutes: 60 },
            { duration_minutes: 90 },
          ],
          error: null,
        }),
      }),
    });

    (supabase.from as jest.Mock)
      .mockReturnValueOnce({ select: mockFrom().select })
      .mockReturnValueOnce({ select: mockTopicsFrom().select })
      .mockReturnValueOnce({ select: mockSessionsFrom().select });

    const result = await computeSkillProgress('user-1', 'skill-1', 60);

    expect(result.minutesSpent).toBe(150);
    expect(result.estMinutesTotal).toBe(300);
    expect(result.percentComplete).toBe(50);
    expect(result.remainingMinutes).toBe(150);
    expect(result.etaDays).toBe(3);
  });

  it('should handle zero estimates with completion percentage', async () => {
    (supabase.from as jest.Mock)
      .mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            data: [{ id: 'roadmap-1' }],
            error: null,
          }),
        }),
      })
      .mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({
            data: [
              { est_minutes: 0, completed_at: '2024-01-01' },
              { est_minutes: 0, completed_at: null },
            ],
            error: null,
          }),
        }),
      })
      .mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          eq: jest.fn().mockResolvedValue({
            data: [{ duration_minutes: 100 }],
            error: null,
          }),
        }),
      });

    const result = await computeSkillProgress('user-1', 'skill-1', 60);

    expect(result.minutesSpent).toBe(100);
    expect(result.estMinutesTotal).toBe(0);
    expect(result.percentComplete).toBe(50); // 1 of 2 topics complete
    expect(result.etaDays).toBeNull();
  });
});


