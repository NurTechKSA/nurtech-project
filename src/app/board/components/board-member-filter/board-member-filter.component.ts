import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  TuiButton,
  TuiDataList,
  TuiDropdown,
  TuiDropdownOpen,
  TuiInput,
  TuiTextfield,
} from '@taiga-ui/core';
import {
  TuiButtonSelect,
  TuiChevron,
  TuiMultiSelectGroupDirective,
} from '@taiga-ui/kit';

import { User } from '@core/user/interfaces/user.interface';
import { UserAvatarComponent } from '@shared/components/user-avatar/user-avatar.component';

import { Member } from '../../../dictionary/interfaces/member.interface';

const MEMBER_FILTER_OPTION = {
  ME: 'me',
  NONE: 'none',
} as const;

const ME_LABEL = 'Я';
const NONE_LABEL = 'Не назначен';

@Component({
  selector: 'app-board-member-filter',
  imports: [
    FormsModule,
    TuiButton,
    TuiButtonSelect,
    TuiChevron,
    TuiDataList,
    TuiDropdown,
    TuiInput,
    TuiMultiSelectGroupDirective,
    TuiTextfield,
    UserAvatarComponent,
  ],
  templateUrl: './board-member-filter.component.html',
  styleUrl: './board-member-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardMemberFilterComponent {
  private readonly dropdownOpen = viewChild(TuiDropdownOpen);

  readonly label = input.required<string>();
  readonly members = input.required<readonly Member[]>();
  readonly currentUser = input<User | null>(null);
  readonly value = model<Member['userId'][]>([]);

  protected readonly specialOption = MEMBER_FILTER_OPTION;
  protected readonly noneLabel = NONE_LABEL;
  protected readonly searchQuery = signal('');
  protected readonly isActive = computed(() => this.value().length > 0);
  protected readonly normalizedQuery = computed(() =>
    this.searchQuery().trim().toLowerCase()
  );

  protected readonly otherMembers = computed(() => {
    const currentUserId = this.currentUser()?.id;

    return this.members().filter(({ userId }) => userId !== currentUserId);
  });

  protected readonly isMeOptionVisible = computed(() => {
    const query = this.normalizedQuery();

    if (!query) {
      return true;
    }

    const user = this.currentUser();

    return (
      ME_LABEL.toLowerCase().includes(query) ||
      Boolean(user?.name.toLowerCase().includes(query)) ||
      Boolean(user?.username.toLowerCase().includes(query))
    );
  });

  protected readonly isNoneOptionVisible = computed(() => {
    const query = this.normalizedQuery();

    return !query || NONE_LABEL.toLowerCase().includes(query);
  });

  protected readonly filteredMembers = computed(() => {
    const query = this.normalizedQuery();

    if (!query) {
      return this.otherMembers();
    }

    return this.otherMembers().filter(
      ({ name, username }) =>
        name.toLowerCase().includes(query) ||
        username.toLowerCase().includes(query)
    );
  });

  protected readonly meOptionLabel = computed(() => {
    const user = this.currentUser();

    return user ? `${ME_LABEL} (${user.name})` : ME_LABEL;
  });

  protected readonly selectedSummary = computed(() => {
    const selected = this.value();

    if (selected.length === 0) {
      return '';
    }

    const firstLabel = this.getSelectedOptionLabel(selected[0]);

    return selected.length === 1
      ? firstLabel
      : `${firstLabel} +${String(selected.length - 1)}`;
  });

  protected readonly buttonLabel = computed(() => {
    const summary = this.selectedSummary();

    return summary ? `${this.label()} · ${summary}` : this.label();
  });

  constructor() {
    effect(() => {
      if (!this.dropdownOpen()?.open()) {
        this.searchQuery.set('');
      }
    });
  }

  protected onSearchInputChange(query: string | null): void {
    this.searchQuery.set(query ?? '');
  }

  private getSelectedOptionLabel(optionValue: Member['userId']): string {
    if (optionValue === MEMBER_FILTER_OPTION.ME) {
      return ME_LABEL;
    }

    if (optionValue === MEMBER_FILTER_OPTION.NONE) {
      return NONE_LABEL;
    }

    const member = this.members().find(({ userId }) => userId === optionValue);

    if (member) {
      return member.name;
    }

    const user = this.currentUser();

    if (user?.id === optionValue) {
      return user.name;
    }

    return optionValue;
  }
}
