import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { BoardFilters } from '../interfaces/board-filters.interface';

const sameFilters = (left: BoardFilters, right: BoardFilters): boolean =>
  (Object.keys(left) as (keyof BoardFilters)[]).every(
    (key) => left[key] === right[key]
  );

@Injectable()
export class BoardFiltersService {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly queryParamMap = toSignal(this.route.queryParamMap, {
    requireSync: true,
  });

  readonly filters = computed<BoardFilters>(
    () => {
      const params = this.queryParamMap();

      return {
        q: params.get('q'),
        assignee: params.get('assignee'),
        reviewer: params.get('reviewer'),
        priority: params.get('priority'),
        type: params.get('type'),
        subsystem: params.get('subsystem'),
        tag: params.get('tag'),
      };
    },
    { equal: sameFilters }
  );

  readonly hasActiveFilters = computed(() =>
    Object.values(this.filters()).some(Boolean)
  );

  updateFilters(filters: Partial<BoardFilters>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filters,
      queryParamsHandling: 'merge',
    });
  }

  resetFilters(): void {
    this.updateFilters(
      Object.fromEntries(Object.keys(this.filters()).map((key) => [key, null]))
    );
  }
}
