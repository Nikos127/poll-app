import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SurveyService, type SurveyPreview, type SurveyStatus } from '../survey.service';
import { EndsInPipe } from '../ends-in.pipe';
import { SURVEY_CATEGORIES } from '../survey-categories';
import { SurveyDialogService } from '../survey-dialog.service';

@Component({
  imports: [RouterLink, EndsInPipe],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly surveyService = inject(SurveyService);
  protected readonly surveyDialogService = inject(SurveyDialogService);
  protected readonly endingSoonSurveys = signal<SurveyPreview[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  private surveyListRequest = 0;
  protected readonly surveyStatus = signal<SurveyStatus>('active');
  protected readonly surveys = signal<SurveyPreview[]>([]);
  protected readonly surveyListState = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly categories = SURVEY_CATEGORIES;
  protected readonly selectedCategory = signal('');

  protected readonly filteredSurveys = computed(() => {
    const category = this.selectedCategory();

    return this.surveys().filter((survey) => category === '' || survey.category === category);
  });

  /** Loads both survey lists when the home page opens. */
  ngOnInit(): void {
    void this.loadEndingSoonSurveys();
    void this.loadSurveys(this.surveyStatus());
  }

  /** Loads the highlighted surveys and updates their loading state. */
  private async loadEndingSoonSurveys(): Promise<void> {
    try {
      const surveys = await this.surveyService.getEndingSoonSurveys();
      this.endingSoonSurveys.set(surveys);
    } catch (error) {
      console.error('Could not load ending-soon surveys:', error);
      this.loadError.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  /** Loads the selected survey list without accepting stale responses. */
  protected async loadSurveys(status: SurveyStatus): Promise<void> {
    const request = ++this.surveyListRequest;
    this.surveyStatus.set(status);
    this.surveyListState.set('loading');

    try {
      const surveys = await this.surveyService.getSurveys(status);

      this.showSurveyList(request, surveys);
    } catch (error) {
      this.showSurveyListError(request, error);
    }
  }

  /** Displays the latest survey list response. */
  private showSurveyList(request: number, surveys: SurveyPreview[]): void {
    if (request === this.surveyListRequest) {
      this.surveys.set(surveys);
      this.surveyListState.set('ready');
    }
  }

  /** Displays a loading error only if it belongs to the current request. */
  private showSurveyListError(request: number, error: unknown): void {
    if (request === this.surveyListRequest) {
      console.error('Could not load surveys:', error);
      this.surveyListState.set('error');
    }
  }
}
