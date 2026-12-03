import { computed, inject } from '@angular/core';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import {
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { catchEffectError } from '@shared/store/catch-effect-error.operator';
import { setLoaded, setLoading } from '@shared/store/status-update.util';
import { withLoadingStatus } from '@shared/store/with-loading-status.util';

import { BoardStore } from './board.store';
import { BoardColumnViewModel } from '../interfaces/board-column-view-model.interface';
import { BoardColumn } from '../interfaces/board-column.interface';
import { BoardFilters } from '../interfaces/board-filters.interface';
import { Board } from '../interfaces/board.interface';
import { ApiBoardService } from '../services/api-board.service';

interface BoardCardsRequest {
  boardId: Board['id'];
  filters: BoardFilters;
}

interface State {
  boardId: Board['id'] | null;
  columns: BoardColumn[];
}

const initialState: State = {
  boardId: null,
  columns: [],
};

// eslint-disable-next-line @typescript-eslint/naming-convention
export const BoardCardsStore = signalStore(
  withDevtools('boardCards'),

  withLoadingStatus(),

  withState(initialState),

  withProps(() => ({
    apiBoardService: inject(ApiBoardService),
    boardStore: inject(BoardStore),
  })),

  withComputed(({ boardId, boardStore, columns }) => ({
    currentBoard: computed(() => {
      return boardStore.boards().find(({ id }) => id === boardId());
    }),
    // TODO: заменить временное объединение данных при реализации колонок доски.
    columnsWithDetails: computed<BoardColumnViewModel[]>(() => {
      const board = boardStore.boards().find(({ id }) => id === boardId());
      const detailsByStatusId = new Map(
        board?.columns.map((column) => [column.statusId, column])
      );

      return columns().map((column) => {
        const details = detailsByStatusId.get(column.statusId);

        return {
          ...details,
          ...column,
          name: details?.name ?? column.statusId,
        };
      });
    }),
  })),

  withMethods(({ apiBoardService, ...store }) => ({
    loadBoardCards: rxMethod<BoardCardsRequest>(
      pipe(
        tap(({ boardId }) => {
          updateState(
            store,
            '[BoardCardsStore] loadBoardCards',
            {
              boardId,
              ...(store.boardId() === boardId ? {} : { columns: [] }),
            },
            setLoading()
          );
        }),
        switchMap(({ boardId, filters }) =>
          apiBoardService.getBoardCards(boardId, filters)
        ),
        tap((columns) => {
          updateState(
            store,
            '[BoardCardsStore] loadBoardCardsSuccess',
            { columns },
            setLoaded()
          );
        }),
        catchEffectError({
          store,
          methodName: '[BoardCardsStore] loadBoardCards',
        })
      )
    ),
  }))
);
