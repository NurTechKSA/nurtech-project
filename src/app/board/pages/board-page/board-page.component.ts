import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { TuiLoader, TuiScrollControls, TuiScrollRef } from '@taiga-ui/core';

import { ProjectStore } from '@core/project/+store/project.store';

import { BoardCardsStore } from '../../+store/board-cards.store';
import { BoardCardComponent } from '../../components/board-card/board-card.component';
import { BoardColumnComponent } from '../../components/board-column/board-column.component';
import { BoardToolbarComponent } from '../../components/board-toolbar/board-toolbar.component';
import { Board } from '../../interfaces/board.interface';

@Component({
  templateUrl: './board-page.component.html',
  styleUrl: './board-page.component.scss',
  imports: [
    BoardCardComponent,
    BoardColumnComponent,
    BoardToolbarComponent,
    TuiLoader,
    TuiScrollControls,
    TuiScrollRef,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [BoardCardsStore],
})
export class BoardPageComponent {
  private readonly boardCardsStore = inject(BoardCardsStore);
  private readonly projectStore = inject(ProjectStore);

  readonly boardId = input.required<Board['id']>();
  readonly board = this.boardCardsStore.currentBoard;
  readonly columns = this.boardCardsStore.columnsWithDetails;
  readonly isLoading = this.boardCardsStore.isLoading;

  constructor() {
    this.boardCardsStore.loadBoardCards(this.boardId);
    this.projectStore.rememberBoard(computed(() => this.board()?.id));
  }
}
