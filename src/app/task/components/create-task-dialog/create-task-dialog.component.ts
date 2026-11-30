import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import {
  TuiButton,
  type TuiDialogContext,
  TuiError,
  TuiInput,
  TuiLoader,
  TuiTextfield,
} from '@taiga-ui/core';
import { TuiForm } from '@taiga-ui/layout';
import { injectContext } from '@taiga-ui/polymorpheus';
import { exhaustMap, filter, Observable, of, pipe, tap } from 'rxjs';

import { MarkdownEditorComponent } from '@shared/components/markdown-editor/markdown-editor.component';
import { ConfirmationService } from '@shared/services/confirmation.service';
import { applyFormServerError } from '@shared/utils/apply-form-server-error.util';
import { getNotBlankValidator } from '@shared/validators/not-blank.util';

import { CreateTaskDialogStore } from '../../+store/create-task-dialog.store';
import { TaskType } from '../../enums/task-type.enum';
import { CreateTaskDialogData } from '../../interfaces/create-task-dialog-data.interface';
import { TaskDetail } from '../../interfaces/task-detail.interface';
import { TaskTypeSelectComponent } from '../task-type-select/task-type-select.component';

const BUG_DESCRIPTION_TEMPLATE = [
  '**Шаги воспроизведения**',
  '',
  '1. ',
  '2. ',
  '',
  '**Ожидаемый результат**',
  '',
  '**Фактический результат**',
].join('\n');

@Component({
  selector: 'app-create-task-dialog',
  imports: [
    MarkdownEditorComponent,
    ReactiveFormsModule,
    TaskTypeSelectComponent,
    TuiAutoFocus,
    TuiButton,
    TuiError,
    TuiForm,
    TuiInput,
    TuiLoader,
    TuiTextfield,
  ],
  templateUrl: './create-task-dialog.component.html',
  styleUrl: './create-task-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CreateTaskDialogStore],
})
export class CreateTaskDialogComponent {
  private readonly createTaskDialogStore = inject(CreateTaskDialogStore);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly context =
    injectContext<TuiDialogContext<TaskDetail, CreateTaskDialogData>>();

  readonly typeOptions = [TaskType.TASK, TaskType.BUG];
  readonly isLoading = this.createTaskDialogStore.isLoading;

  readonly form = inject(FormBuilder).nonNullable.group({
    type: TaskType.TASK,
    title: [
      '',
      [getNotBlankValidator('Введите название'), Validators.maxLength(100)],
    ],
    description: ['', Validators.maxLength(5000)],
  });

  readonly selectedType = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });

  readonly onCancelButtonClick = rxMethod<void>(
    pipe(
      exhaustMap(() => this.canClose()),
      filter(Boolean),
      tap(() => {
        this.context.$implicit.complete();
      })
    )
  );

  constructor() {
    this.context.data.registerCanClose(() => this.canClose());

    effect(() => {
      if (this.createTaskDialogStore.isError()) {
        applyFormServerError(this.form, this.createTaskDialogStore.error());
      }
    });
  }

  onTaskTypeChange(type: TaskType): void {
    const { type: typeControl, description } = this.form.controls;

    typeControl.setValue(type);

    if (type === TaskType.BUG && !description.value.trim()) {
      description.setValue(BUG_DESCRIPTION_TEMPLATE);
    }
  }

  onFormSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();

      return;
    }

    const { type, title, description } = this.form.getRawValue();

    this.createTaskDialogStore.createTask({
      payload: {
        type,
        title: title.trim(),
        description: description.trim() ? description : null,
      },
      callback: (task) => {
        this.context.completeWith(task);
      },
    });
  }

  private canClose(): Observable<boolean> {
    if (this.isLoading()) {
      return of(false);
    }

    return this.hasChanges()
      ? this.confirmationService.confirmUnsavedChanges()
      : of(true);
  }

  private hasChanges(): boolean {
    const { type, title, description } = this.form.getRawValue();

    return (
      type !== TaskType.TASK ||
      title.trim().length > 0 ||
      description.trim().length > 0
    );
  }
}
