import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SurveyDialogService {
  private readonly dialogOpen = signal(false);

  readonly isOpen = this.dialogOpen.asReadonly();

  /** Requests that the survey creation dialog open. */
  open(): void {
    this.dialogOpen.set(true);
  }

  /** Requests that the survey creation dialog close. */
  close(): void {
    this.dialogOpen.set(false);
  }
}
