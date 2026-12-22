import { Injectable } from '@angular/core';
import { createClient, type PostgrestError } from '@supabase/supabase-js';

import type { SurveyDraft } from './survey-create.interface';
import type { SurveyDetailData, SurveyResult } from './survey-detail.interface';
import { MILLISECONDS_PER_DAY } from './time.constants';

const ENDING_SOON_DAYS = 3;
const ENDING_SOON_LIMIT = 3;
const SURVEY_PREVIEW_FIELDS = 'id, title, category, ends_at';
const SURVEY_DETAIL_FIELDS = `
  id, title, description, category, ends_at,
  questions (id, title, position, allow_multiple, question_options (id, label, position))
`;

export interface SurveyPreview {
  id: string;
  title: string;
  category: string;
  ends_at: string | null;
}

export type SurveyStatus = 'active' | 'past';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  private readonly supabase = createClient(
    'https://pzzlkwwctjrmmegrfcvg.supabase.co',
    'sb_publishable_I6dwWVswpowkNjtaa6EIiA_FzogiUJM',
  );

  /** Loads up to three active surveys in order of their approaching deadline. */
  async getEndingSoonSurveys(): Promise<SurveyPreview[]> {
    const now = new Date();
    const deadline = new Date(now.getTime() + ENDING_SOON_DAYS * MILLISECONDS_PER_DAY);
    const response = await this.supabase
      .from('surveys')
      .select(SURVEY_PREVIEW_FIELDS)
      .gt('ends_at', now.toISOString())
      .lte('ends_at', deadline.toISOString())
      .order('ends_at', { ascending: true })
      .limit(ENDING_SOON_LIMIT);
    return this.readData(response) ?? [];
  }

  /** Loads either active or archived surveys, newest first. */
  async getSurveys(status: SurveyStatus): Promise<SurveyPreview[]> {
    const now = new Date().toISOString();
    const query = this.supabase
      .from('surveys')
      .select(SURVEY_PREVIEW_FIELDS)
      .order('created_at', { ascending: false });
    const response = await (status === 'active'
      ? query.or(`ends_at.is.null,ends_at.gt.${now}`)
      : query.lte('ends_at', now));
    return this.readData(response) ?? [];
  }

  /** Publishes a complete survey and returns its database ID. */
  async publishSurvey(survey: SurveyDraft): Promise<string> {
    const response = await this.supabase.rpc('publish_survey', {
      p_title: survey.title,
      p_description: survey.description,
      p_category: survey.category,
      p_ends_at: survey.ends_at,
      p_questions: survey.questions,
    });
    return this.requireSurveyId(this.readData(response));
  }

  /** Loads a survey with its questions and options in their original order. */
  async getSurvey(id: string): Promise<SurveyDetailData | null> {
    const response = await this.supabase
      .from('surveys')
      .select(SURVEY_DETAIL_FIELDS)
      .eq('id', id)
      .maybeSingle();
    const survey: SurveyDetailData | null = this.readData(response);
    return survey ? this.sortSurvey(survey) : null;
  }

  /** Saves all selected answer options as one survey submission. */
  async submitSurvey(surveyId: string, optionIds: string[]): Promise<void> {
    const response = await this.supabase.rpc('submit_survey', {
      p_survey_id: surveyId,
      p_option_ids: optionIds,
    });
    this.readData(response);
  }

  /** Loads the aggregated vote counts and percentages for one survey. */
  async getSurveyResults(surveyId: string): Promise<SurveyResult[]> {
    const response = await this.supabase.rpc('get_survey_results', {
      p_survey_id: surveyId,
    });
    return this.readData(response) ?? [];
  }

  /** Subscribes to result updates and returns a function that closes the channel. */
  watchSurveyResults(surveyId: string, onUpdate: () => void): () => void {
    const channel = this.supabase
      .channel(`survey:${surveyId}`, { config: { private: false } })
      .on('broadcast', { event: 'results_updated' }, onUpdate)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          onUpdate();
        }
      });
    return () => {
      void this.supabase.removeChannel(channel);
    };
  }

  /** Sorts questions and answer options by their stored positions. */
  private sortSurvey(survey: SurveyDetailData): SurveyDetailData {
    survey.questions.sort((a, b) => a.position - b.position);
    for (const question of survey.questions) {
      question.question_options.sort((a, b) => a.position - b.position);
    }
    return survey;
  }

  /** Returns the requested data or forwards the database error. */
  private readData<T>(response: { data: T | null; error: PostgrestError | null }): T | null {
    if (response.error) {
      throw response.error;
    }
    return response.data;
  }

  /** Checks that publishing returned a usable survey identifier. */
  private requireSurveyId(data: unknown): string {
    if (typeof data !== 'string') {
      throw new Error('No survey ID returned.');
    }
    return data;
  }
}
