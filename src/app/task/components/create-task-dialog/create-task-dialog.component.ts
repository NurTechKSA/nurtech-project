import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { filter, tap } from 'rxjs';

import { UserRef } from '@core/user/interfaces/user-ref.interface';
import { MarkdownEditorComponent } from '@shared/components/markdown-editor/markdown-editor.component';
import { ErrorResponse } from '@shared/interfaces/error-response.interface';
import { NotificationService } from '@shared/services/notification.service';
import { applyFormServerError } from '@shared/utils/apply-form-server-error.util';
import { getNotBlankValidator } from '@shared/validators/not-blank.util';
import { ProjectStatusesStore } from '@status/+store/project-statuses.store';
import { Status } from '@status/interfaces/status.interface';

import { CreateTaskDialogStore } from '../../+store/create-task-dialog.store';
import { Subsystem } from '../../../dictionary/interfaces/subsystem.interface';
import { Priority } from '../../enums/priority.enum';
import { TaskType } from '../../enums/task-type.enum';
import { CreateTaskDialogData } from '../../interfaces/create-task-dialog-data.interface';
import { TaskDetail } from '../../interfaces/task-detail.interface';
import { CreateTaskMetaFieldsComponent } from '../create-task-meta-fields/create-task-meta-fields.component';
import { TaskTypeSelectComponent } from '../task-type-select/task-type-select.component';

const UNPROCESSABLE_ENTITY_STATUS: number = HttpStatusCode.UnprocessableEntity;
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
    CreateTaskMetaFieldsComponent,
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
  private readonly projectStatusesStore = inject(ProjectStatusesStore);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostElement =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fb = inject(FormBuilder);
  private readonly context =
    injectContext<TuiDialogContext<TaskDetail, CreateTaskDialogData>>();

  private readonly initialType = this.context.data.type ?? TaskType.TASK;
  private readonly initialStatusId = this.context.data.statusId ?? null;
  private readonly initialDescription =
    this.initialType === TaskType.BUG ? BUG_DESCRIPTION_TEMPLATE : '';
  private readonly defaultStatusId = computed(() => {
    const validInitial = this.availableStatuses().find(
      ({ id }) => id === this.initialStatusId
    )?.id;

    return (
      validInitial ?? this.availableStatuses().at(0)?.id ?? this.initialStatusId
    );
  });

  readonly typeOptions = [TaskType.TASK, TaskType.BUG];
  readonly isLoading = this.createTaskDialogStore.isLoading;
  readonly availableStatuses = computed(() =>
    this.projectStatusesStore
      .statuses()
      .filter((status) => !status.requiresReason)
  );
  readonly selectedStatusId = signal<Status['id'] | null>(this.initialStatusId);

  readonly form = this.fb.group({
    type: this.fb.nonNullable.control<TaskType>(this.initialType),
    title: this.fb.nonNullable.control('', [
      getNotBlankValidator('Введите название'),
      Validators.maxLength(100),
    ]),
    description: this.fb.nonNullable.control(
      this.initialDescription,
      Validators.maxLength(5000)
    ),
    statusId: this.fb.control<Status['id'] | null>(this.initialStatusId),
    priority: this.fb.nonNullable.control<Priority>(Priority.MEDIUM),
    assigneeId: this.fb.control<UserRef['userId'] | null>(null),
    reviewerId: this.fb.control<UserRef['userId'] | null>(null),
    subsystemId: this.fb.control<Subsystem['id'] | null>(null),
  });

  constructor() {
    this.watchFormChanges();

    effect(() => {
      this.syncDefaultStatus();
    });

    effect(() => {
      this.handleError();
    });
  }

  onTaskTypeChange(type: TaskType): void {
    const { type: typeControl, description } = this.form.controls;

    typeControl.setValue(type);

    if (type === TaskType.BUG && !description.value.trim()) {
      description.setValue(BUG_DESCRIPTION_TEMPLATE);
    }
  }

  onStatusIdChange(statusId: Status['id']): void {
    this.selectedStatusId.set(statusId);
    this.form.controls.statusId.setValue(statusId);
  }

  onPriorityChange(priority: Priority): void {
    this.form.controls.priority.setValue(priority);
  }

  onAssigneeIdChange(assigneeId: UserRef['userId'] | null): void {
    this.form.controls.assigneeId.setValue(assigneeId);
  }

  onReviewerIdChange(reviewerId: UserRef['userId'] | null): void {
    this.form.controls.reviewerId.setValue(reviewerId);
  }

  onSubsystemIdChange(subsystemId: Subsystem['id'] | null): void {
    this.form.controls.subsystemId.setValue(subsystemId);
  }

  onCancelButtonClick(): void {
    this.context.data.closable$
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
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalidControl();

      return;
    }

    const {
      type,
      title,
      description,
      statusId,
      priority,
      assigneeId,
      reviewerId,
      subsystemId,
    } = this.form.getRawValue();

    this.createTaskDialogStore.createTask({
      payload: {
        type,
        title: title.trim(),
        description: description.trim() ? description : null,
        ...(statusId ? { statusId } : {}),
        priority,
        assigneeId,
        reviewerId,
        subsystemId,
      },
      callback: (task) => {
        this.context.completeWith(task);
      },
    });
  }

  private watchFormChanges(): void {
    this.form.valueChanges
      .pipe(
        tap(() => {
          this.context.data.canClose$$.next(!this.hasUserInput());
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  private syncDefaultStatus(): void {
    const statuses = this.availableStatuses();
    const firstStatus = statuses.at(0);

    if (!firstStatus) {
      return;
    }

    const currentStatusId = this.form.controls.statusId.value;
    const isCurrentAvailable = statuses.some(
      ({ id }) => id === currentStatusId
    );

    if (
      currentStatusId === null ||
      (this.projectStatusesStore.isLoaded() && !isCurrentAvailable)
    ) {
      this.form.controls.statusId.setValue(firstStatus.id, {
        emitEvent: false,
      });
      this.selectedStatusId.set(firstStatus.id);
    }
  }

  private handleError(): void {
    if (!this.createTaskDialogStore.isError()) {
      return;
    }

    const error = this.createTaskDialogStore.error();
    const isApplied = applyFormServerError(this.form, error);

    if (isApplied) {
      this.focusFirstInvalidControl();

      return;
    }

    if (
      error instanceof HttpErrorResponse &&
      error.status === UNPROCESSABLE_ENTITY_STATUS
    ) {
      const response = error.error as Partial<ErrorResponse> | null;
      const message = response?.error?.message;

      if (message) {
        this.notificationService.showError(message);
      }
    }
  }

  private focusFirstInvalidControl(): void {
    const invalidControl = this.hostElement.querySelector<HTMLElement>(
      'input.ng-invalid, textarea.ng-invalid, [aria-invalid="true"]'
    );

    invalidControl?.focus();
  }

  private hasUserInput(): boolean {
    const {
      type,
      title,
      description,
      statusId,
      priority,
      assigneeId,
      reviewerId,
      subsystemId,
    } = this.form.getRawValue();

    return (
      type !== this.initialType ||
      title.trim().length > 0 ||
      description.trim() !== this.initialDescription.trim() ||
      statusId !== this.defaultStatusId() ||
      priority !== Priority.MEDIUM ||
      assigneeId !== null ||
      reviewerId !== null ||
      subsystemId !== null
    );
  }
}
