import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  forwardRef,
  inject,
  Injector,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { TuiInput } from '@taiga-ui/core';
import { tap } from 'rxjs';

import { parseDuration } from '@shared/utils/duration-parser.util';
import { formatDuration } from '@shared/utils/format-duration.util';

/**
 * Поле формы: преобразует введённую длительность в минуты.
 * Обязательность и границы задаются валидаторами внешнего FormControl.
 *
 * @example
 * <app-duration-input label="Время" formControlName="minutes" />
 * <tui-error formControlName="minutes" />
 */
@Component({
  selector: 'app-duration-input',
  imports: [TuiInput],
  templateUrl: './duration-input.component.html',
  styleUrl: './duration-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DurationInputComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DurationInputComponent),
      multi: true,
    },
  ],
})
export class DurationInputComponent
  implements ControlValueAccessor, Validator, OnInit
{
  private readonly injector = inject(Injector);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private onChange?: (minutes: number | null) => void;
  private onTouched?: () => void;
  readonly label = input.required<string>();
  protected readonly text = signal('');
  protected readonly disabled = signal(false);

  ngOnInit(): void {
    this.injector
      .get(NgControl, null, { self: true })
      ?.control?.events.pipe(
        tap(() => {
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  protected get invalid(): boolean {
    const control = this.injector.get(NgControl, null, { self: true })?.control;

    return control?.invalid === true && control.touched;
  }

  writeValue(minutes: number | null): void {
    this.text.set(minutes === null ? '' : formatDuration(minutes));
  }

  registerOnChange(fn: (minutes: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  validate(): ValidationErrors | null {
    return this.text().trim() && parseDuration(this.text()) === null
      ? { other: 'Некорректный формат. Используйте формат: 2h 30m, 2h или 45m' }
      : null;
  }

  protected onDurationInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.text.set(text);
    this.onChange?.(parseDuration(text));
  }

  protected onDurationBlur(): void {
    this.onTouched?.();
  }
}
