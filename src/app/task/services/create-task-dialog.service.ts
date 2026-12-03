import { EnvironmentInjector, inject, Injectable } from '@angular/core';
import { TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { BehaviorSubject, Observable, of, switchMap, take } from 'rxjs';

import { ConfirmationService } from '@shared/services/confirmation.service';

import { CreateTaskDialogComponent } from '../components/create-task-dialog/create-task-dialog.component';
import { CreateTaskDialogData } from '../interfaces/create-task-dialog-data.interface';
import { TaskDetail } from '../interfaces/task-detail.interface';

@Injectable()
export class CreateTaskDialogService {
  private readonly dialogService = inject(TuiDialogService);
  private readonly confirmationService = inject(ConfirmationService);
  // Нужен EnvironmentInjector роута :projectKey: NodeInjector через PolymorpheusOutlet не дотягивается до route.providers
  private readonly environmentInjector = inject(EnvironmentInjector);

  open(
    options: Pick<CreateTaskDialogData, 'type' | 'statusId'> = {}
  ): Observable<TaskDetail> {
    const canClose$$ = new BehaviorSubject(true);
    const closable$ = canClose$$.pipe(
      take(1),
      switchMap((canClose) =>
        canClose ? of(true) : this.confirmationService.confirmUnsavedChanges()
      )
    );

    return this.dialogService.open<TaskDetail>(
      new PolymorpheusComponent(
        CreateTaskDialogComponent,
        this.environmentInjector
      ),
      {
        label: 'Новая задача',
        size: 'l',
        data: {
          ...options,
          canClose$$,
          closable$,
        } satisfies CreateTaskDialogData,
        // eslint-disable-next-line @smarttools/rxjs/finnish
        closable: closable$,
        // eslint-disable-next-line @smarttools/rxjs/finnish
        dismissible: closable$,
      }
    );
  }
}
