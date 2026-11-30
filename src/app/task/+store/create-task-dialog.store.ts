import { inject } from '@angular/core';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { signalStore, withMethods, withProps, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, exhaustMap, filter, pipe, tap, throwError } from 'rxjs';

import { ProjectStore } from '@core/project/+store/project.store';
import { OptionalCallback } from '@shared/interfaces/optional-callback.interface';
import { catchEffectError } from '@shared/store/catch-effect-error.operator';
import { setLoaded, setLoading } from '@shared/store/status-update.util';
import { withLoadingStatus } from '@shared/store/with-loading-status.util';

import { TaskCreateRequest } from '../interfaces/api/requests/task-create-request.interface';
import { TaskDetail } from '../interfaces/task-detail.interface';
import { ApiTaskService } from '../services/api-task.service';

interface CreateTaskParams extends OptionalCallback<TaskDetail> {
  payload: TaskCreateRequest;
}

// eslint-disable-next-line @typescript-eslint/naming-convention
export const CreateTaskDialogStore = signalStore(
  withDevtools('create-task-dialog'),
  withLoadingStatus(),
  withState<{ error: unknown }>({ error: null }),
  withProps(() => ({
    apiTaskService: inject(ApiTaskService),
    projectStore: inject(ProjectStore),
  })),
  withMethods(({ apiTaskService, projectStore, ...store }) => ({
    createTask: rxMethod<CreateTaskParams>(
      pipe(
        filter(
          () => !store.isLoading() && Boolean(projectStore.currentProjectId())
        ),
        tap(() => {
          updateState(
            store,
            '[CreateTaskDialogStore] createTask',
            { error: null },
            setLoading()
          );
        }),
        exhaustMap(({ payload, callback }) =>
          apiTaskService
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            .createTask(projectStore.currentProjectId()!, payload)
            .pipe(
              tap((task) => {
                updateState(
                  store,
                  '[CreateTaskDialogStore] createTaskSuccess',
                  setLoaded()
                );
                callback?.(task);
              }),
              catchError((error: unknown) => {
                updateState(
                  store,
                  '[CreateTaskDialogStore] createTaskFailure',
                  {
                    error,
                  }
                );

                return throwError(() => error);
              })
            )
        ),
        catchEffectError({
          store,
          methodName: '[CreateTaskDialogStore] createTask',
        })
      )
    ),
  }))
);
