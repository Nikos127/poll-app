import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'endsIn', standalone: true })
export class EndsInPipe implements PipeTransform {
  transform(endsAt: string | null): string {
    if (!endsAt) {
      return '';
    }

    const remainingMs = Date.parse(endsAt) - Date.now();

    if (remainingMs <= 0) {
      return 'Ended';
    }

    const hoursRemaining = remainingMs / (60 * 60 * 1000);

    if (hoursRemaining < 24) {
      return 'Ends in less than a day';
    }

    const days = Math.ceil(hoursRemaining / 24);
    return `Ends in ${days} ${days === 1 ? 'day' : 'days'}`;
  }
}
