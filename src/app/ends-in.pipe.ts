import { Pipe, type PipeTransform } from '@angular/core';

import { MILLISECONDS_PER_DAY } from './time.constants';

@Pipe({ name: 'endsIn', standalone: true })
export class EndsInPipe implements PipeTransform {
  /** Formats a survey deadline as a readable status. */
  transform(endsAt: string | null): string {
    if (!endsAt) {
      return 'No deadline';
    }
    const remainingMs = Date.parse(endsAt) - Date.now();
    if (remainingMs <= 0) {
      return `Ended on ${new Date(endsAt).toLocaleDateString('de-DE')}`;
    }
    return this.formatRemainingTime(remainingMs);
  }

  /** Formats the remaining duration of an active survey. */
  private formatRemainingTime(remainingMs: number): string {
    if (remainingMs < MILLISECONDS_PER_DAY) {
      return 'Ends in less than a day';
    }
    const days = Math.ceil(remainingMs / MILLISECONDS_PER_DAY);
    return `Ends in ${days} ${days === 1 ? 'day' : 'days'}`;
  }
}
