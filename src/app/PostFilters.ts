import type { MilitaryBuilding, PostType } from '../model/MilitaryBuilding';
import { vacancies } from '../domain/postRules';

/** Every active condition must be true. Unknown quantities do not match a
 * numeric filter, even if a different edition supplies that quantity. */
export interface PostFilters {
  /** Match a zero-based player slot, including computer players. */
  readonly owner?: number | undefined;
  /** Limit results to a single type of post. */
  readonly type?: PostType | undefined;
  /** Require space after counting pending claims. */
  readonly vacant?: boolean;
  /** Include only posts with no coins on site. */
  readonly empty?: boolean;
  /** Match disabled coin deliveries regardless of the armor delivery setting. */
  readonly blocked?: boolean;
  /** Include only posts that differ from their imported state. */
  readonly edited?: boolean;
}

/**
 * Apply one query to both the map and its keyboard-accessible directory.
 * @param post - Current values, including edits made in this session.
 * @param changed - Whether this address differs from the imported record.
 * @param filters - User-selected player, type and status filters.
 * @returns True when the post matches all selected conditions.
 */
export function matchesPost(
  post: MilitaryBuilding,
  changed: boolean,
  filters: PostFilters,
): boolean {
  if (filters.owner !== undefined && filters.owner !== post.owner) return false;
  if (filters.type && filters.type !== post.type) return false;
  if (filters.edited && !changed) return false;
  if (filters.empty && post.coins !== 0) return false;
  if (filters.blocked && post.acceptsCoins !== false) return false;
  return !filters.vacant || (vacancies(post) ?? 0) > 0;
}
