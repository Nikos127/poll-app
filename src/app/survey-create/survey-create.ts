import { Component, inject, signal, afterNextRender, ElementRef, Injector } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { formatDate } from '@angular/common';
import { SURVEY_CATEGORIES } from '../survey-categories';
import { SurveyService } from '../survey.service';
import { SurveyDialogService } from '../survey-dialog.service';
import type { SurveyDraft } from '../survey-create.interface';

const MIN_ANSWER_OPTIONS = 2;
const END_OF_DAY = 'T23:59:59.999';
const REQUIRED_TEXT_VALIDATORS = [Validators.required, Validators.pattern(/\S/)];

/** Rejects an end date that has already passed. */
function validateSurveyEndDate(control: AbstractControl): ValidationErrors | null {
  const endDate: unknown = control.value;

  if (typeof endDate !== 'string' || endDate === '') {
    return null;
  }

  return new Date(`${endDate}${END_OF_DAY}`).getTime() <= Date.now() ? { pastDate: true } : null;
}

type QuestionForm = FormGroup<{
  title: FormControl<string>;
  allow_multiple: FormControl<boolean>;
  options: FormArray<FormControl<string>>;
}>;

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-survey-create',
  styleUrl: './survey-create.scss',
  templateUrl: './survey-create.html',
})
export class SurveyCreate {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly surveyService = inject(SurveyService);
  protected readonly surveyDialogService = inject(SurveyDialogService);
  protected readonly isPublishing = signal(false);
  protected readonly publishedId = signal<string | null>(null);
  protected readonly publishError = signal('');
  private readonly showFieldErrors = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly categories = SURVEY_CATEGORIES;
  protected readonly textLimits = {
    title: 80,
    description: 400,
    question: 140,
    answer: 80,
  } as const;

  /** Returns today's date as the earliest allowed end date. */
  protected get minEndDate(): string {
    return formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  }

  protected readonly form = this.fb.group({
    title: ['', REQUIRED_TEXT_VALIDATORS],
    description: [''],
    category: ['', Validators.required],
    ends_at: ['', validateSurveyEndDate],
    questions: this.fb.array([this.createQuestion()]),
  });

  /** Creates an empty question with the required minimum of answer options. */
  private createQuestion(): QuestionForm {
    return this.fb.group({
      title: ['', REQUIRED_TEXT_VALIDATORS],
      allow_multiple: [false],
      options: this.fb.array(
        Array.from({ length: MIN_ANSWER_OPTIONS }, () =>
          this.fb.control('', REQUIRED_TEXT_VALIDATORS),
        ),
      ),
    });
  }

  /** Returns the editable list of question groups. */
  protected get questions(): FormArray<QuestionForm> {
    return this.form.controls.questions;
  }

  /** Adds a blank question to the draft. */
  protected addQuestion(): void {
    this.questions.push(this.createQuestion());
  }

  /** Removes a question or clears the last remaining question. */
  protected removeQuestion(index: number): void {
    if (this.questions.length > 1) {
      this.questions.removeAt(index);
    } else {
      const question = this.questions.at(0);

      question.controls.title.reset();
      question.controls.options.controls.forEach((option) => option.reset());
    }
  }

  /** Adds a required answer field to the specified question. */
  protected addOption(questionIndex: number): void {
    const options = this.questions.at(questionIndex).controls.options;

    options.push(this.fb.control('', REQUIRED_TEXT_VALIDATORS));
  }

  /** Removes or clears an option while retaining the minimum option count. */
  protected removeOption(questionIndex: number, optionIndex: number): void {
    const options = this.questions.at(questionIndex).controls.options;

    if (options.length > MIN_ANSWER_OPTIONS) {
      options.removeAt(optionIndex);
    } else {
      options.at(optionIndex).reset();
    }
  }
  /** Validates the draft and starts publishing it if no request is pending. */
  protected async publish(): Promise<void> {
    if (this.isPublishing() || this.publishedId()) {
      return;
    }
    this.publishError.set('');
    if (this.validateDraft()) {
      await this.saveDraft();
    }
  }

  /** Shows the first invalid field when publishing is blocked. */
  private validateDraft(): boolean {
    this.form.controls.ends_at.updateValueAndValidity();

    if (this.form.invalid) {
      this.showFieldErrors.set(true);
      this.focusInvalidField();
      return false;
    }

    return true;
  }

  /** Returns the first invalid control in form order. */
  protected get firstInvalidField(): FormControl<string> | undefined {
    if (!this.showFieldErrors()) {
      return undefined;
    }
    const { title, category, ends_at } = this.form.controls;
    const questionFields = this.questions.controls.flatMap(({ controls }) => [
      controls.title,
      ...controls.options.controls,
    ]);
    return [title, category, ends_at, ...questionFields].find((field) => field.invalid);
  }

  /** Moves focus to the field after Angular displays its error. */
  private focusInvalidField(): void {
    afterNextRender(
      () => {
        this.host.nativeElement
          .querySelector<HTMLElement>('[aria-describedby="survey-field-error"]')
          ?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Converts the selected end date to the final moment of that day. */
  private createDraft(): SurveyDraft {
    const survey = this.form.getRawValue();
    const endsAt = survey.ends_at ? new Date(`${survey.ends_at}${END_OF_DAY}`).toISOString() : null;
    return { ...survey, ends_at: endsAt };
  }

  /** Saves the draft and updates the publishing status. */
  private async saveDraft(): Promise<void> {
    this.isPublishing.set(true);
    try {
      const id = await this.surveyService.publishSurvey(this.createDraft());
      this.publishedId.set(id);
    } catch (error) {
      console.error(error);
      this.publishError.set('The survey could not be published.');
    } finally {
      this.isPublishing.set(false);
    }
  }
}
