import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { SurveyCreate } from './survey-create/survey-create';
import { SurveyDialogService } from './survey-dialog.service';

@Component({
  imports: [RouterOutlet, SurveyCreate],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly surveyDialogService = inject(SurveyDialogService);

  private readonly surveyDialog = viewChild<ElementRef<HTMLDialogElement>>('surveyDialog');

  /** Keeps the native modal in sync with its shared state. */
  constructor() {
    effect(() => this.syncSurveyDialog());
  }

  /** Opens or closes the native dialog when its state changes. */
  private syncSurveyDialog(): void {
    const dialog = this.surveyDialog()?.nativeElement;
    const isOpen = this.surveyDialogService.isOpen();
    if (!dialog) {
      return;
    }
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }
}
