import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { buildHttpParams } from '@shared/utils/build-http-params.util';

import { BoardCardsResponse } from '../interfaces/api/board-cards-response.interface';
import { BoardListResponse } from '../interfaces/api/board-list-response.interface';
import { BoardColumn } from '../interfaces/board-column.interface';
import { BoardFilters } from '../interfaces/board-filters.interface';
import { Board } from '../interfaces/board.interface';

@Injectable({ providedIn: 'root' })
export class ApiBoardService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'projects';

  getBoards(projectId: string): Observable<Board[]> {
    return this.http
      .get<BoardListResponse>(`${this.endpoint}/${projectId}/boards`)
      .pipe(map(({ items }) => items));
  }

  getBoardCards(
    boardId: Board['id'],
    filters: BoardFilters = {}
  ): Observable<BoardColumn[]> {
    return this.http
      .get<BoardCardsResponse>(`boards/${boardId}/cards`, {
        params: buildHttpParams(filters),
      })
      .pipe(map(({ columns }) => columns));
  }
}
