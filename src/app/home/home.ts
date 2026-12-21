import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SurveyService, type SurveyPreview, type SurveyStatus } from '../survey.service';
import { EndsInPipe } from '../ends-in.pipe';
import { SURVEY_CATEGORIES } from '../survey-categories';

@Component({
  imports: [RouterLink, EndsInPipe],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly surveyService = inject(SurveyService);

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

  ngOnInit(): void {
    void this.loadEndingSoonSurveys();
    void this.loadSurveys(this.surveyStatus());
  }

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

  protected async loadSurveys(status: SurveyStatus): Promise<void> {
    const request = ++this.surveyListRequest;
    this.surveyStatus.set(status);
    this.surveyListState.set('loading');

    try {
      const surveys = await this.surveyService.getSurveys(status);

      if (request === this.surveyListRequest) {
        this.surveys.set(surveys);
        this.surveyListState.set('ready');
      }
    } catch (error) {
      if (request === this.surveyListRequest) {
        console.error('Could not load surveys:', error);
        this.surveyListState.set('error');
      }
    }
  }
}
