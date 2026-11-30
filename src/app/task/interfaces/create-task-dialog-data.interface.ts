import { BehaviorSubject, Observable } from 'rxjs';

export interface CreateTaskDialogData {
  canClose$$: BehaviorSubject<boolean>;
  closable$: Observable<boolean>;
}
