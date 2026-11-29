import { inject } from '@angular/core';
import { updateState } from '@angular-architects/ngrx-toolkit';
import { signalStoreFeature, type, withMethods } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, concatMap, EMPTY, pipe, tap } from 'rxjs';

import { TaskUpdateRequest } from '../interfaces/api/requests/task-update-request.interface';
import { TaskDetail } from '../interfaces/task-detail.interface';
import { ApiTaskService } from '../services/api-task.service';

type TaskAutosaveField = Exclude<keyof TaskUpdateRequest, 'description'>;

interface FieldUpdate {
  taskId: TaskDetail['id'];
  payload: TaskUpdateRequest;
}

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function withTaskFieldAutosave() {
  return signalStoreFeature(
    { state: type<{ task: TaskDetail | null }>() },
    withMethods((store, apiTaskService = inject(ApiTaskService)) => {
      const saveField = rxMethod<FieldUpdate>(
        pipe(
          concatMap(({ taskId, payload }) =>
            apiTaskService.updateTask(taskId, payload).pipe(
              tap((task) => {
                if (store.task()?.id === taskId) {
                  updateState(store, '[TaskStore] updateFieldSuccess', {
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
        updateField<K extends TaskAutosaveField>(
          field: K,
          value: Exclude<TaskUpdateRequest[K], undefined>
        ): void {
          const taskId = store.task()?.id;

          if (!taskId) {
            return;
          }

          const payload: TaskUpdateRequest = {};
          payload[field] = value;

          saveField({ taskId, payload });
        },
      };
    })
  );
}
