import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SURVEY_CATEGORIES } from '../survey-categories';
import { SurveyService } from '../survey.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-survey-create',
  styleUrl: './survey-create.scss',
  templateUrl: './survey-create.html',
})
export class SurveyCreate {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly surveyService = inject(SurveyService);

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

  private createQuestion() {
    return this.fb.group({
      title: ['', Validators.required],
      allow_multiple: [false],
      options: this.fb.array([
        this.fb.control('', Validators.required),
        this.fb.control('', Validators.required),
      ]),
    });
  }
  protected get questions() {
    return this.form.controls.questions;
  }

  protected addQuestion(): void {
    this.questions.push(this.createQuestion());
  }

  protected removeQuestion(index: number): void {
    if (index === 0) {
      const question = this.questions.at(0);

      question.controls.title.reset();
      question.controls.options.controls.forEach((option) => option.reset());
    } else {
      this.questions.removeAt(index);
    }
  }

  protected addOption(questionIndex: number): void {
    const options = this.questions.at(questionIndex).controls.options;

    options.push(this.fb.control('', Validators.required));
  }

  protected removeOption(questionIndex: number, optionIndex: number): void {
    const options = this.questions.at(questionIndex).controls.options;

    if (options.length > 2) {
      options.removeAt(optionIndex);
    } else {
      options.at(optionIndex).reset();
    }
  }
  protected async publish(): Promise<void> {
    if (this.isPublishing() || this.publishedId()) {
      return;
    }

    this.publishError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.publishError.set('Please complete all required fields.');
      return;
    }

    const survey = this.form.getRawValue();

    const endsAt = survey.ends_at ? new Date(`${survey.ends_at}T23:59:59.999`).toISOString() : null;

    this.isPublishing.set(true);

    try {
      const id = await this.surveyService.publishSurvey({
        ...survey,
        ends_at: endsAt,
      });

      this.publishedId.set(id);
    } catch (error) {
      console.error(error);
      this.publishError.set('The survey could not be published.');
    } finally {
      this.isPublishing.set(false);
    }
  }
}
