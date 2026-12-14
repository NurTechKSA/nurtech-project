import { Pipe, PipeTransform } from '@angular/core';

import { formatDuration } from '@shared/utils/format-duration.util';

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(minutes: number | null): string {
    return minutes === null ? '—' : formatDuration(minutes);
  }
}
