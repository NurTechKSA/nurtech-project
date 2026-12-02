import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  signal,
} from '@angular/core';
import { TuiButton, TuiDataList, TuiDropdown, TuiIcon } from '@taiga-ui/core';
import { TuiChevron } from '@taiga-ui/kit';

import { Subsystem } from '../../../dictionary/interfaces/subsystem.interface';

@Component({
  selector: 'app-task-subsystem-select',
  imports: [TuiButton, TuiChevron, TuiDataList, TuiDropdown, TuiIcon],
  templateUrl: './task-subsystem-select.component.html',
  styleUrl: './task-subsystem-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskSubsystemSelectComponent {
  readonly subsystems = input.required<readonly Subsystem[]>();
  readonly value = model<Subsystem | null>(null);
  readonly viewOnly = input(false);
  readonly isOpen = signal(false);
  readonly displayName = computed(() => this.value()?.name ?? 'Не выбрано');

  onSubsystemOptionClick(subsystem: Subsystem | null): void {
    this.isOpen.set(false);

    if (subsystem?.id !== this.value()?.id) {
      this.value.set(subsystem);
    }
  }
}
