import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { TuiButton, TuiIcon } from '@taiga-ui/core';

import { RestrictByPermissionDirective } from '@core/permissions/directives/restrict-by-permission.directive';
import { ProjectPermission } from '@core/permissions/enums/project-permission.enum';

import { Board } from '../../interfaces/board.interface';

@Component({
  selector: 'app-board-toolbar',
  imports: [RestrictByPermissionDirective, TuiButton, TuiIcon],
  templateUrl: './board-toolbar.component.html',
  styleUrl: './board-toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardToolbarComponent {
  readonly boardName = input<Board['name'] | null>();
  readonly createTaskClick = output();

  protected readonly permission = ProjectPermission;

  onCreateTaskButtonClick(): void {
    this.createTaskClick.emit();
  }
}
