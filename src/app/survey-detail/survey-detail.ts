import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, DestroyRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { SurveyService } from '../survey.service';
import type { SurveyDetailData, QuestionData, SurveyResult } from '../survey-detail.interface';
import { SurveyDialogService } from '../survey-dialog.service';
import { calculatePreviewResults } from '../survey-results-preview';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-survey-detail',
  styleUrl: './survey-detail.scss',
  templateUrl: './survey-detail.html',
})
export class SurveyDetail implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly surveyService = inject(SurveyService);
  private stopWatchingResults?: () => void;
  private surveyRequest = 0;
  private resultsRequest = 0;

  protected readonly surveyDialogService = inject(SurveyDialogService);
  protected readonly survey = signal<SurveyDetailData | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly results = signal<SurveyResult[]>([]);
  protected readonly resultsState = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly showMobileResults = signal(false);
  protected readonly selectedOptions = signal<Record<string, string[]>>({});
  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly submitError = signal(false);
  private readonly pendingResults = signal<SurveyResult[] | null>(null);
  protected readonly isPreviewing = computed(() => {
    return (
      !this.submitted() &&
      !this.isSubmitting() &&
      !this.isClosed() &&
      Object.values(this.selectedOptions()).some((options) => options.length > 0)
    );
  });

  private readonly displayedResults = computed(() => {
    const pending = this.pendingResults();

    if (pending) {
      return pending;
    }
    const survey = this.survey();
    const results = this.results();
    return survey && this.isPreviewing()
      ? calculatePreviewResults(survey, results, this.selectedOptions())
      : results;
  });

  protected readonly hasResults = computed(() => {
    return this.displayedResults().some((result) => result.votes > 0);
  });

  protected readonly resultsByOption = computed<Record<string, SurveyResult | undefined>>(() => {
    return Object.fromEntries(this.displayedResults().map((result) => [result.option_id, result]));
  });

  protected readonly allAnswered = computed(() => {
    const survey = this.survey();
    const selected = this.selectedOptions();
    return (
      survey !== null && survey.questions.every((question) => selected[question.id]?.length > 0)
    );
  });

  /** Loads a survey whenever the route parameter changes. */
  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      void this.loadSurvey(params.get('id'));
    });
  }

  /** Closes the realtime subscription and invalidates pending requests. */
  ngOnDestroy(): void {
    this.stopResultUpdates();
    this.surveyRequest++;
  }

  /** Updates the chosen options for one question. */
  protected selectAnswer(question: QuestionData, optionId: string, checked: boolean): void {
    this.selectedOptions.update((previous) => {
      const current = previous[question.id] ?? [];
      const options = question.allow_multiple
        ? this.updateMultipleOptions(current, optionId, checked)
        : [optionId];
      return { ...previous, [question.id]: options };
    });
  }

  /** Determines whether the current survey's deadline has passed. */
  protected isClosed(): boolean {
    const endsAt = this.survey()?.ends_at;
    return !!endsAt && Date.parse(endsAt) <= Date.now();
  }

  /** Validates the current selection and starts submitting its answers. */
  protected async completeSurvey(): Promise<void> {
    const survey = this.survey();
    if (!this.canSubmit(survey)) {
      return;
    }
    this.pendingResults.set(this.displayedResults());
    this.isSubmitting.set(true);
    this.submitError.set(false);
    await this.submitAnswers(survey.id, this.surveyRequest);
  }

  /** Loads the selected survey and ignores outdated responses. */
  private async loadSurvey(id: string | null): Promise<void> {
    const request = ++this.surveyRequest;
    this.resetSurvey();
    try {
      const survey = id ? await this.surveyService.getSurvey(id) : null;
      if (request === this.surveyRequest) {
        this.showSurvey(survey);
      }
    } catch (error) {
      this.showSurveyError(request, error);
    } finally {
      this.finishSurveyLoad(request);
    }
  }

  /** Clears state associated with the previous survey. */
  private resetSurvey(): void {
    this.stopResultUpdates();
    this.isLoading.set(true);
    this.loadError.set(false);
    this.survey.set(null);
    this.selectedOptions.set({});
    this.submitted.set(false);
    this.isSubmitting.set(false);
    this.submitError.set(false);
    this.results.set([]);
    this.pendingResults.set(null);
    this.resultsState.set('loading');
  }

  /** Disconnects the current realtime channel and invalidates pending result reads. */
  private stopResultUpdates(): void {
    this.stopWatchingResults?.();
    this.stopWatchingResults = undefined;
    this.resultsRequest++;
  }

  /** Displays the loaded survey and subscribes to its vote updates. */
  private showSurvey(survey: SurveyDetailData | null): void {
    this.survey.set(survey);
    if (!survey) {
      return;
    }

    this.submitted.set(this.hasStoredVote(survey.id));

    this.stopWatchingResults = this.surveyService.watchSurveyResults(survey.id, () => {
      if (this.survey()?.id === survey.id) {
        void this.loadResults();
      }
    });
    void this.loadResults();
  }

  /** Displays an error if loading the current survey failed. */
  private showSurveyError(request: number, error: unknown): void {
    if (request === this.surveyRequest) {
      console.error(error);
      this.loadError.set(true);
    }
  }

  /** Ends the loading state only for the current survey. */
  private finishSurveyLoad(request: number): void {
    if (request === this.surveyRequest) {
      this.isLoading.set(false);
    }
  }

  /** Adds or removes an option from a multiple-choice selection. */
  private updateMultipleOptions(current: string[], optionId: string, checked: boolean): string[] {
    return checked
      ? [...current.filter((id) => id !== optionId), optionId]
      : current.filter((id) => id !== optionId);
  }

  /** Checks whether the user is allowed to submit the current survey. */
  private canSubmit(survey: SurveyDetailData | null): survey is SurveyDetailData {
    return (
      survey !== null &&
      this.allAnswered() &&
      !this.isClosed() &&
      !this.isSubmitting() &&
      !this.submitted()
    );
  }

  /** Sends the selected options and handles the submission outcome. */
  private async submitAnswers(surveyId: string, request: number): Promise<void> {
    try {
      const optionIds = Object.values(this.selectedOptions()).flat();
      await this.surveyService.submitSurvey(surveyId, optionIds);
      this.rememberVote(surveyId);
      this.showSubmissionSuccess(request);
    } catch (error) {
      this.showSubmissionError(request, error);
    } finally {
      this.finishSubmission(request);
    }
  }

  /** Confirms submission and refreshes the results for the same survey. */
  private showSubmissionSuccess(request: number): void {
    if (request === this.surveyRequest) {
      this.submitted.set(true);
      void this.loadResults();
    }
  }

  /** Reports a failed submission only while its survey is still displayed. */
  private showSubmissionError(request: number, error: unknown): void {
    if (request === this.surveyRequest) {
      console.error(error);
      this.submitError.set(true);
      this.pendingResults.set(null);
    }
  }

  /** Clears the submitting state only for the current survey. */
  private finishSubmission(request: number): void {
    if (request === this.surveyRequest) {
      this.isSubmitting.set(false);
    }
  }

  /** Fetches the latest aggregated results for the displayed survey. */
  private async loadResults(): Promise<void> {
    const survey = this.survey();
    if (!survey) {
      return;
    }
    const request = ++this.resultsRequest;
    try {
      const results = await this.surveyService.getSurveyResults(survey.id);
      this.showResults(request, results);
    } catch (error) {
      this.showResultsError(request, error);
    }
  }

  /** Displays result data from the most recent request. */
  private showResults(request: number, results: SurveyResult[]): void {
    if (request === this.resultsRequest) {
      this.results.set(results);
      if (this.submitted()) {
        this.pendingResults.set(null);
      }
      this.resultsState.set('ready');
    }
  }

  /** Reports a result loading error if the request is still current. */
  private showResultsError(request: number, error: unknown): void {
    if (request === this.resultsRequest) {
      console.error(error);
      this.resultsState.set('error');
    }
  }

  /** Returns the storage key for one survey. */
  private voteStorageKey(surveyId: string): string {
    return `poll-app:voted:${surveyId}`;
  }

  /** Checks whether this browser has voted in the survey. */
  private hasStoredVote(surveyId: string): boolean {
    try {
      return localStorage.getItem(this.voteStorageKey(surveyId)) === 'true';
    } catch {
      return false;
    }
  }

  /** Remembers a confirmed vote in this browser. */
  private rememberVote(surveyId: string): void {
    try {
      localStorage.setItem(this.voteStorageKey(surveyId), 'true');
    } catch {
      // The vote is already saved in Supabase if browser storage is blocked.
    }
  }
}
