import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { TuiInput } from '@taiga-ui/core';

import { DurationPipe } from '@shared/pipes/duration.pipe';
import { parseDuration } from '@shared/utils/duration-parser.util';
import { getDurationValidator } from '@shared/validators/duration.util';
import { getRequiredValidator } from '@shared/validators/required.util';

/**
 * Поле формы: принимает текст длительности, передаёт в FormControl минуты.
 * Проверяет исходный текст; ошибки выводятся через `tui-error` того же контрола.
 *
 * @example
 * <app-duration-input label="Время" formControlName="minutes"
 *   required [minMinutes]="1" [maxMinutes]="1440" />
 * <tui-error formControlName="minutes" />
 */
@Component({
  selector: 'app-duration-input',
  imports: [ReactiveFormsModule, TuiInput],
  templateUrl: './duration-input.component.html',
  styleUrl: './duration-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    DurationPipe,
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
export class DurationInputComponent implements ControlValueAccessor, Validator {
  private readonly durationPipe = inject(DurationPipe);
  private onChange?: (minutes: number | null) => void;
  private onTouched?: () => void;
  private onValidatorChange?: () => void;

  readonly label = input.required<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly minMinutes = input<number>();
  readonly maxMinutes = input<number>();

  protected readonly textControl = new FormControl('', { nonNullable: true });

  constructor() {
    effect(() => {
      const validators = [
        getDurationValidator({
          min: this.minMinutes(),
          max: this.maxMinutes(),
        }),
      ];

      if (this.required()) {
        validators.push(getRequiredValidator());
      }

      this.textControl.setValidators(validators);
      this.textControl.updateValueAndValidity({ emitEvent: false });
      this.onValidatorChange?.();
    });
  }

  writeValue(minutes: number | null): void {
    this.textControl.setValue(
      minutes === null ? '' : this.durationPipe.transform(minutes),
      { emitEvent: false }
    );
  }

  registerOnChange(fn: (minutes: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean): void {
    if (disabled) {
      this.textControl.disable({ emitEvent: false });

      return;
    }

    this.textControl.enable({ emitEvent: false });
  }

  validate(): ValidationErrors | null {
    return this.textControl.errors;
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;

    this.onChange?.(parseDuration(text));
  }

  protected onBlur(): void {
    this.textControl.markAsTouched();
    this.onTouched?.();
  }
}
