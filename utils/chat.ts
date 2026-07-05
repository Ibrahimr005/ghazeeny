/**
 * Chat history is fetched newest-first (created_at desc) and capped, then
 * displayed and replayed to the model oldest-first. Reverses a newest-first
 * list into chronological order without mutating the input.
 */
export function toChronological<T>(newestFirst: readonly T[]): T[] {
  return [...newestFirst].reverse();
}