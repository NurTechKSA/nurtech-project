import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';

import { User } from '@core/user/interfaces/user.interface';

import { BoardMemberFilterComponent } from './board-member-filter.component';
import { Member } from '../../../dictionary/interfaces/member.interface';

const CURRENT_USER: User = {
  id: 'u-clara',
  name: 'Клара Участник',
  username: 'clara_member',
};

const MEMBERS: readonly Member[] = [
  {
    userId: CURRENT_USER.id,
    name: CURRENT_USER.name,
    username: CURRENT_USER.username,
  },
  {
    userId: 'u-anna',
    name: 'Анна Владелец',
    username: 'anna_owner',
  },
  {
    userId: 'u-denis',
    name: 'Денис Разработчик',
    username: 'denis_member',
  },
];

@Component({
  imports: [BoardMemberFilterComponent, TuiRoot],
  template: `
    <tui-root>
      <app-board-member-filter
        [currentUser]="currentUser()"
        [label]="label()"
        [members]="members()"
        [(value)]="value" />
    </tui-root>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostComponent {
  readonly label = signal('Исполнитель');
  readonly members = signal(MEMBERS);
  readonly currentUser = signal<User | null>(CURRENT_USER);
  readonly value = signal<Member['userId'][]>([]);
}

describe('BoardMemberFilterComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [provideTaiga()],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  function getTriggerButton(): HTMLButtonElement {
    const button = (fixture.nativeElement as HTMLElement).querySelector(
      'button.board-member-filter__trigger'
    );

    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('Trigger button not found');
    }

    return button;
  }

  function getOptionButtons(): HTMLButtonElement[] {
    return Array.from(
      document.body.querySelectorAll<HTMLButtonElement>(
        'tui-dropdown button.board-member-filter__option'
      )
    );
  }

  function getSearchInput(): HTMLInputElement {
    const input = document.body.querySelector(
      'tui-dropdown input[aria-label="Поиск участника"]'
    );

    if (!(input instanceof HTMLInputElement)) {
      throw new Error('Search input not found');
    }

    return input;
  }

  async function openDropdown(): Promise<void> {
    getTriggerButton().click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('shows default label and formats active button labels', async () => {
    expect(getTriggerButton().textContent.trim()).toBe('Исполнитель');

    host.value.set(['me']);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getTriggerButton().textContent.trim()).toBe('Исполнитель · Я');

    host.value.set(['none']);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getTriggerButton().textContent.trim()).toBe(
      'Исполнитель · Не назначен'
    );

    host.value.set(['u-denis']);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getTriggerButton().textContent.trim()).toBe(
      'Исполнитель · Денис Разработчик'
    );

    host.value.set(['me', 'u-anna']);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getTriggerButton().textContent.trim()).toBe('Исполнитель · Я +1');

    host.value.set([]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(getTriggerButton().textContent.trim()).toBe('Исполнитель');
  });

  it('renders Me and Unassigned first without duplicating currentUser in members', async () => {
    await openDropdown();

    const labels = getOptionButtons().map((button) =>
      button.textContent.replaceAll(/\s+/g, ' ').trim()
    );

    expect(labels).toEqual([
      'КУ Я (Клара Участник)',
      'Не назначен',
      'АВ Анна Владелец',
      'ДР Денис Разработчик',
    ]);
  });

  it('toggles multiple values while keeping dropdown open', async () => {
    await openDropdown();

    const options = getOptionButtons();
    options[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.value()).toEqual(['me']);
    expect(document.body.querySelector('tui-dropdown')).not.toBeNull();

    options[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.value()).toEqual(['me', 'none']);

    const checkboxes = getOptionButtons().map((button) =>
      button.querySelector<HTMLInputElement>('input[type="checkbox"]')
    );
    expect(checkboxes[0]?.checked).toBe(true);
    expect(checkboxes[1]?.checked).toBe(true);
    expect(checkboxes[2]?.checked).toBe(false);

    options[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.value()).toEqual(['none']);
    expect(getOptionButtons()[0].getAttribute('aria-selected')).toBe('false');
    expect(getOptionButtons()[1].getAttribute('aria-selected')).toBe('true');
  });

  it('filters options by search query and resets search when closed', async () => {
    await openDropdown();

    const searchInput = getSearchInput();
    searchInput.value = 'denis_member';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(
      getOptionButtons().map((button) =>
        button.textContent.replaceAll(/\s+/g, ' ').trim()
      )
    ).toEqual(['ДР Денис Разработчик']);

    searchInput.value = 'неизвестный';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(getOptionButtons()).toEqual([]);

    await openDropdown();
    expect(document.body.querySelector('tui-dropdown')).toBeNull();

    await openDropdown();
    expect(getSearchInput().value).toBe('');
    expect(getOptionButtons()).toHaveLength(4);
  });
});
