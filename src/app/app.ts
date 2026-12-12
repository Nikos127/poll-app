import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SurveyService, type SurveyPreview } from './survey.service';
import { EndsInPipe } from './ends-in.pipe';

@Component({
  imports: [RouterOutlet, EndsInPipe],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly surveyService = inject(SurveyService);

  protected readonly endingSoonSurveys = signal<SurveyPreview[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);

  ngOnInit(): void {
    void this.loadEndingSoonSurveys();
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
}
