import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { BoardFiltersService } from './board-filters.service';

describe('BoardFiltersService', () => {
  const params$$ = new BehaviorSubject(
    convertToParamMap({ assignee: 'me,none', q: '  bug  ', task: 'DEMO-1' })
  );
  const navigate = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    params$$.next(
      convertToParamMap({ assignee: 'me,none', q: '  bug  ', task: 'DEMO-1' })
    );
    navigate.mockClear();

    TestBed.configureTestingModule({
      providers: [
        BoardFiltersService,
        {
          provide: ActivatedRoute,
          useValue: {
            // ActivatedRoute uses this fixed property name for its observable.
            // eslint-disable-next-line @smarttools/rxjs/finnish
            queryParamMap: params$$.asObservable(),
            snapshot: { queryParamMap: params$$.value },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    });
  });

  it('reads comma-separated URL filters and ignores unrelated query parameters', () => {
    const service = TestBed.inject(BoardFiltersService);
    const initialFilters = service.filters();

    expect(initialFilters).toEqual({ assignee: ['me', 'none'], q: 'bug' });
    expect(service.hasActiveFilters()).toBe(true);

    params$$.next(
      convertToParamMap({ assignee: 'me,none', q: '  bug  ', task: 'DEMO-2' })
    );

    expect(service.filters()).toBe(initialFilters);
  });

  it('removes only board filters when resetting', async () => {
    const service = TestBed.inject(BoardFiltersService);

    await service.resetFilters();

    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: {
          q: null,
          assignee: null,
          reviewer: null,
          priority: null,
          type: null,
          subsystem: null,
          tag: null,
        },
        queryParamsHandling: 'merge',
      })
    );
  });

  it('writes a multivalue filter to the URL', async () => {
    const service = TestBed.inject(BoardFiltersService);

    await service.setFilter('type', ['task', 'bug']);

    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { type: 'task,bug' },
        queryParamsHandling: 'merge',
      })
    );
  });
});
