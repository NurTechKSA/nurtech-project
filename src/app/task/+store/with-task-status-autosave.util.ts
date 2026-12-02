import { inject } from '@angular/core';
import { updateState } from '@angular-architects/ngrx-toolkit';
import { signalStoreFeature, type, withMethods } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, concatMap, EMPTY, pipe, tap } from 'rxjs';

import { TaskMoveRequest } from '../interfaces/api/requests/task-move-request.interface';
import { TaskDetail } from '../interfaces/task-detail.interface';
import { ApiTaskService } from '../services/api-task.service';

interface StatusUpdate {
  taskId: TaskDetail['id'];
  payload: TaskMoveRequest;
}

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function withTaskStatusAutosave() {
  return signalStoreFeature(
    { state: type<{ task: TaskDetail | null }>() },
    withMethods((store, apiTaskService = inject(ApiTaskService)) => {
      const saveStatus = rxMethod<StatusUpdate>(
        pipe(
          concatMap(({ taskId, payload }) =>
            apiTaskService.moveTask(taskId, payload).pipe(
              tap((task) => {
                if (store.task()?.id === taskId) {
                  updateState(store, '[TaskStore] updateStatusSuccess', {
                    task,
                  });
                }
              }),
              catchError(() => EMPTY)
            )
          )
        )
      );

      return {
        updateStatus(payload: TaskMoveRequest): void {
          const taskId = store.task()?.id;

          if (!taskId) {
            return;
          }

          saveStatus({ taskId, payload });
        },
      };
    })
  );
}
