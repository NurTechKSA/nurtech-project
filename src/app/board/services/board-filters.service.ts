import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import {
  BOARD_MULTI_FILTER_KEYS,
  BoardFilterKey,
  BoardFilters,
} from '../interfaces/board-filters.interface';

const sameFilters = (left: BoardFilters, right: BoardFilters): boolean =>
  left.q === right.q &&
  BOARD_MULTI_FILTER_KEYS.every(
    (key) => left[key]?.join(',') === right[key]?.join(',')
  );

@Injectable()
export class BoardFiltersService {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly filters = computed<BoardFilters>(
    () => {
      const params = this.queryParams();
      const filters: BoardFilters = {};
      const query = params.get('q')?.trim();

      if (query) {
        filters.q = query;
      }

      for (const key of BOARD_MULTI_FILTER_KEYS) {
        const values = params
          .get(key)
          ?.split(',')
          .map((value) => value.trim())
          .filter(Boolean);

        if (values?.length) {
          filters[key] = values;
        }
      }

      return filters;
    },
    { equal: sameFilters }
  );

  readonly hasActiveFilters = computed(
    () => Object.keys(this.filters()).length > 0
  );

  setFilter(
    key: BoardFilterKey,
    value: string | readonly string[] | null
  ): Promise<boolean> {
    const serialized =
      typeof value === 'string'
        ? value.trim()
        : (value
            ?.map((item) => item.trim())
            .filter(Boolean)
            .join(',') ?? null);

    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [key]: serialized === '' ? null : serialized },
      queryParamsHandling: 'merge',
    });
  }

  resetFilters(): Promise<boolean> {
    const filterParams = Object.fromEntries(
      (['q', ...BOARD_MULTI_FILTER_KEYS] as BoardFilterKey[]).map((key) => [
        key,
        null,
      ])
    );

    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filterParams,
      queryParamsHandling: 'merge',
    });
  }
}
