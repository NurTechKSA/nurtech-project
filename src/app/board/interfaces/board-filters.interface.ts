export const BOARD_MULTI_FILTER_KEYS = [
  'assignee',
  'reviewer',
  'priority',
  'type',
  'subsystem',
  'tag',
] as const;

export type BoardMultiFilterKey = (typeof BOARD_MULTI_FILTER_KEYS)[number];
export type BoardFilterKey = 'q' | BoardMultiFilterKey;

export interface BoardFilters {
  q?: string;
  assignee?: string[];
  reviewer?: string[];
  priority?: string[];
  type?: string[];
  subsystem?: string[];
  tag?: string[];
}
