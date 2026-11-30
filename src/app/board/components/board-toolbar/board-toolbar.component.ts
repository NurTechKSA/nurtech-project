import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { TuiButton, TuiIcon } from '@taiga-ui/core';

import { Board } from '../../interfaces/board.interface';
import { BoardFiltersService } from '../../services/board-filters.service';

@Component({
  selector: 'app-board-toolbar',
  imports: [TuiButton, TuiIcon],
  templateUrl: './board-toolbar.component.html',
  styleUrl: './board-toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardToolbarComponent {
  private readonly boardFilters = inject(BoardFiltersService);

  readonly boardName = input<Board['name'] | null>();
  protected readonly hasActiveFilters = this.boardFilters.hasActiveFilters;

  protected resetFilters(): void {
    void this.boardFilters.resetFilters();
  }
}
