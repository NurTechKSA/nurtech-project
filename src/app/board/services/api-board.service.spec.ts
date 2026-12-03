import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ApiBoardService } from './api-board.service';

describe('ApiBoardService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('sends URL filters to the board cards endpoint', async () => {
    const service = TestBed.inject(ApiBoardService);
    const http = TestBed.inject(HttpTestingController);
    const result = firstValueFrom(
      service.getBoardCards('board-1', {
        q: 'bug',
        assignee: 'me,none',
        reviewer: null,
        priority: null,
        type: 'bug',
        subsystem: null,
        tag: null,
      })
    );

    const request = http.expectOne(
      (request) => request.url === 'boards/board-1/cards'
    );

    expect(request.request.params.get('q')).toBe('bug');
    expect(request.request.params.get('assignee')).toBe('me,none');
    expect(request.request.params.get('type')).toBe('bug');
    request.flush({ columns: [] });
    await expect(result).resolves.toEqual([]);
    http.verify();
  });
});
