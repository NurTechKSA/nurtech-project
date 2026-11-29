import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { filter, finalize, Observable, of, tap } from 'rxjs';

import { MarkdownEditorComponent } from '@shared/components/markdown-editor/markdown-editor.component';
import { ConfirmationService } from '@shared/services/confirmation.service';
import { applyFormServerError } from '@shared/utils/apply-form-server-error.util';
import { getTrimmedMaxLengthValidator } from '@shared/validators/trimmed-max-length.util';
import { getTrimmedRequiredValidator } from '@shared/validators/trimmed-required.util';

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
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly context =
    injectContext<TuiDialogContext<TaskDetail, CreateTaskDialogData>>();
  private readonly titleInput =
    viewChild.required<ElementRef<HTMLInputElement>>('titleInput');
  private readonly markdownEditor = viewChild.required(MarkdownEditorComponent);
  private isConfirming = false;

  readonly typeOptions = [TaskType.TASK, TaskType.BUG];
  readonly isLoading = this.createTaskDialogStore.isLoading;

  readonly form = inject(FormBuilder).nonNullable.group({
    type: TaskType.TASK,
    title: [
      '',
      [
        getTrimmedRequiredValidator('Введите название'),
        getTrimmedMaxLengthValidator(100),
      ],
    ],
    description: ['', Validators.maxLength(5000)],
  });

  readonly selectedType = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });

  constructor() {
    this.context.data.registerCanClose(() => this.canClose());
  }

  onTaskTypeChange(type: TaskType): void {
    const { type: typeControl, description } = this.form.controls;

    typeControl.setValue(type);

    if (type === TaskType.BUG && !description.value.trim()) {
      description.setValue(BUG_DESCRIPTION_TEMPLATE);
    }
  }

  onCancelButtonClick(): void {
    this.canClose()
      .pipe(
        filter(Boolean),
        tap(() => {
          this.context.$implicit.complete();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  onFormSubmit(): void {
    if (this.isLoading()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalidControl();

      return;
    }

    const { type, title, description } = this.form.getRawValue();

    this.createTaskDialogStore.createTask({
      payload: {
        type,
        title: title.trim(),
        description: description.trim() ? description : null,
      },
      onSuccess: (task) => {
        this.context.completeWith(task);
      },
      onError: (error) => {
        this.handleError(error);
      },
    });
  }

  private canClose(): Observable<boolean> {
    if (this.isLoading() || this.isConfirming) {
      return of(false);
    }

    if (!this.hasChanges()) {
      return of(true);
    }

    this.isConfirming = true;

    return this.confirmationService.confirmUnsavedChanges().pipe(
      finalize(() => {
        this.isConfirming = false;
      })
    );
  }

  private hasChanges(): boolean {
    const { type, title, description } = this.form.getRawValue();

    return (
      type !== TaskType.TASK ||
      title.trim().length > 0 ||
      description.trim().length > 0
    );
  }

  private handleError(error: unknown): void {
    if (applyFormServerError(this.form, error)) {
      // Пока шла отправка, tui-loader делал форму inert, фокус — после рендера
      afterNextRender(
        () => {
          this.focusFirstInvalidControl();
        },
        { injector: this.injector }
      );
    }
  }

  private focusFirstInvalidControl(): void {
    if (this.form.controls.title.invalid) {
      this.titleInput().nativeElement.focus();
    } else if (this.form.controls.description.invalid) {
      this.markdownEditor().focus();
    }
  }
}
