import { describe, it, expect } from 'vitest';
import { STATUS_CONFIG, PRIORITY_CONFIG, formatDate } from '../utils/constants';

describe('Constants Utils', () => {
  it('should have all status configurations', () => {
    expect(STATUS_CONFIG.todo).toBeDefined();
    expect(STATUS_CONFIG.in_progress).toBeDefined();
    expect(STATUS_CONFIG.review).toBeDefined();
    expect(STATUS_CONFIG.done).toBeDefined();
  });

  it('should have all priority configurations', () => {
    expect(PRIORITY_CONFIG.low).toBeDefined();
    expect(PRIORITY_CONFIG.urgent).toBeDefined();
  });

  it('should format dates correctly', () => {
    const formatted = formatDate('2026-06-15');
    expect(formatted).toContain('Jun');
    expect(formatted).toContain('15');
    expect(formatted).toContain('2026');
  });

  it('should return null for empty dates', () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate('')).toBeNull();
  });
});
