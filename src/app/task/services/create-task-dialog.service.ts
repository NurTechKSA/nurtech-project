import { inject, Injectable, Injector } from '@angular/core';
import { TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { defer, Observable, of } from 'rxjs';

import { CreateTaskDialogComponent } from '../components/create-task-dialog/create-task-dialog.component';
import { CreateTaskDialogData } from '../interfaces/create-task-dialog-data.interface';
import { TaskDetail } from '../interfaces/task-detail.interface';

@Injectable()
export class CreateTaskDialogService {
  private readonly dialogService = inject(TuiDialogService);
  private readonly injector = inject(Injector);

  open(): Observable<TaskDetail> {
    let canClose: () => Observable<boolean> = () => of(true);
    const closable$ = defer(() => canClose());
    const data: CreateTaskDialogData = {
      registerCanClose: (guard) => {
        canClose = guard;
      },
    };

    return this.dialogService.open<TaskDetail>(
      new PolymorpheusComponent(CreateTaskDialogComponent, this.injector),
      {
        label: 'Новая задача',
        size: 'l',
        data,
        // Имена опций задаёт Taiga, суффикс $ к ним не применить
        /* eslint-disable @smarttools/rxjs/finnish */
        closable: closable$,
        dismissible: closable$,
        /* eslint-enable @smarttools/rxjs/finnish */
      }
    );
  }
}
