import { toChronological } from '@/utils/chat';

describe('toChronological', () => {
  test('reverses a newest-first list into oldest-first', () => {
    const newestFirst = [{ t: 3 }, { t: 2 }, { t: 1 }];
    expect(toChronological(newestFirst)).toEqual([{ t: 1 }, { t: 2 }, { t: 3 }]);
  });

  test('does not mutate the input', () => {
    const input = [1, 2, 3];
    toChronological(input);
    expect(input).toEqual([1, 2, 3]);
  });

  test('handles empty list', () => {
    expect(toChronological([])).toEqual([]);
  });
});