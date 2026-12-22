import { Component, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';

import { SURVEY_CATEGORIES } from '../survey-categories';
import { SurveyService } from '../survey.service';
import { SurveyDialogService } from '../survey-dialog.service';
import type { SurveyDraft } from '../survey-create.interface';

const MIN_ANSWER_OPTIONS = 2;
const END_OF_DAY = 'T23:59:59.999';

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

  protected readonly categories = SURVEY_CATEGORIES;

  protected readonly form = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    category: ['', Validators.required],
    ends_at: [''],
    questions: this.fb.array([this.createQuestion()]),
  });

  /** Creates an empty question with the required minimum of answer options. */
  private createQuestion(): QuestionForm {
    return this.fb.group({
      title: ['', Validators.required],
      allow_multiple: [false],
      options: this.fb.array(
        Array.from({ length: MIN_ANSWER_OPTIONS }, () => this.fb.control('', Validators.required)),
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

  /** Clears the first question or removes any subsequent question. */
  protected removeQuestion(index: number): void {
    if (index === 0) {
      const question = this.questions.at(0);

      question.controls.title.reset();
      question.controls.options.controls.forEach((option) => option.reset());
    } else {
      this.questions.removeAt(index);
    }
  }

  /** Adds a required answer field to the specified question. */
  protected addOption(questionIndex: number): void {
    const options = this.questions.at(questionIndex).controls.options;

    options.push(this.fb.control('', Validators.required));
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

  /** Marks invalid fields and explains why publishing cannot proceed. */
  private validateDraft(): boolean {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.publishError.set('Please complete all required fields.');
      return false;
    }
    return true;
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
