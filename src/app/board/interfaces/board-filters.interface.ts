/** Filter values use the comma-separated format expected by the board API. */
export interface BoardFilters {
  q: string | null;
  assignee: string | null;
  reviewer: string | null;
  priority: string | null;
  type: string | null;
  subsystem: string | null;
  tag: string | null;
}
