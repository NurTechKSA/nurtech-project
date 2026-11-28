import { Observable } from 'rxjs';

export interface CreateTaskDialogData {
  registerCanClose: (canClose: () => Observable<boolean>) => void;
}
