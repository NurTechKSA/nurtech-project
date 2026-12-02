import { BehaviorSubject, Observable } from 'rxjs';

import { Status } from '@status/interfaces/status.interface';

import { TaskType } from '../enums/task-type.enum';

export interface CreateTaskDialogData {
  type?: TaskType;
  statusId?: Status['id'];
  canClose$$: BehaviorSubject<boolean>;
  closable$: Observable<boolean>;
}
