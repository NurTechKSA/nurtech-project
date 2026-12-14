import { Clipboard } from '@angular/cdk/clipboard';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';
import { TuiButton, TuiHint } from '@taiga-ui/core';

@Component({
  selector: 'app-copy-button',
  imports: [TuiButton, TuiHint],
  templateUrl: './copy-button.component.html',
  styleUrl: './copy-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopyButtonComponent {
  private readonly clipboard = inject(Clipboard);

  readonly text = input.required<string>();
  readonly label = input('Копировать');
  readonly copied = output();

  protected onCopyClick(): void {
    if (this.clipboard.copy(this.text())) {
      this.copied.emit();
    }
  }
}
