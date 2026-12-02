import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TuiError } from '@taiga-ui/core';

import { UserStore } from '@core/user/+store/user.store';
import { UserRef } from '@core/user/interfaces/user-ref.interface';
import { Status } from '@status/interfaces/status.interface';

import { MemberStore } from '../../../dictionary/+store/member.store';
import { SubsystemStore } from '../../../dictionary/+store/subsystem.store';
import { Subsystem } from '../../../dictionary/interfaces/subsystem.interface';
import { Priority } from '../../enums/priority.enum';
import { TaskMemberSelectComponent } from '../task-member-select/task-member-select.component';
import { TaskPrioritySelectComponent } from '../task-priority-select/task-priority-select.component';
import { TaskStatusSelectComponent } from '../task-status-select/task-status-select.component';
import { TaskSubsystemSelectComponent } from '../task-subsystem-select/task-subsystem-select.component';

@Component({
  selector: 'app-create-task-meta-fields',
  imports: [
    ReactiveFormsModule,
    TaskMemberSelectComponent,
    TaskPrioritySelectComponent,
    TaskStatusSelectComponent,
    TaskSubsystemSelectComponent,
    TuiError,
  ],
  templateUrl: './create-task-meta-fields.component.html',
  styleUrl: './create-task-meta-fields.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTaskMetaFieldsComponent {
  private readonly memberStore = inject(MemberStore);
  private readonly subsystemStore = inject(SubsystemStore);
  private readonly userStore = inject(UserStore);

  readonly form = input.required<FormGroup>();
  readonly statuses = input.required<Status[]>();
  readonly statusId = input<Status['id'] | null>(null);
  readonly priority = input.required<Priority>();

  readonly statusIdChange = output<Status['id']>();
  readonly priorityChange = output<Priority>();
  readonly assigneeIdChange = output<UserRef['userId'] | null>();
  readonly reviewerIdChange = output<UserRef['userId'] | null>();
  readonly subsystemIdChange = output<Subsystem['id'] | null>();

  readonly members = this.memberStore.entities;
  readonly subsystems = this.subsystemStore.entities;
  readonly hasSubsystems = this.subsystemStore.hasSubsystems;

  readonly selectedAssignee = signal<UserRef | null>(null);
  readonly selectedReviewer = signal<UserRef | null>(null);
  readonly selectedSubsystem = signal<Subsystem | null>(null);

  readonly selectedStatus = computed(
    () => this.statuses().find(({ id }) => id === this.statusId()) ?? null
  );

  readonly currentUser = computed<UserRef | null>(() => {
    const user = this.userStore.currentUser();

    return user
      ? { userId: user.id, name: user.name, username: user.username }
      : null;
  });

  onStatusValueChange(status: Status): void {
    this.statusIdChange.emit(status.id);
  }

  onPriorityValueChange(priority: Priority): void {
    this.priorityChange.emit(priority);
  }

  onAssigneeValueChange(assignee: UserRef | null): void {
    this.selectedAssignee.set(assignee);
    this.assigneeIdChange.emit(assignee?.userId ?? null);
  }

  onReviewerValueChange(reviewer: UserRef | null): void {
    this.selectedReviewer.set(reviewer);
    this.reviewerIdChange.emit(reviewer?.userId ?? null);
  }

  onSubsystemValueChange(subsystem: Subsystem | null): void {
    this.selectedSubsystem.set(subsystem);
    this.subsystemIdChange.emit(subsystem?.id ?? null);
  }
}
