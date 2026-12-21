import { Injectable } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import type { SurveyDraft } from './survey-create.interface';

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

  async getEndingSoonSurveys(): Promise<SurveyPreview[]> {
    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 72 * 60 * 60 * 1000);

    const { data, error } = await this.supabase
      .from('surveys')
      .select('id, title, category, ends_at')
      .gt('ends_at', now.toISOString())
      .lte('ends_at', inThreeDays.toISOString())
      .order('ends_at', { ascending: true })
      .limit(3);

    if (error) {
      throw error;
    }

    return data ?? [];
  }

  async getSurveys(status: SurveyStatus): Promise<SurveyPreview[]> {
    const now = new Date().toISOString();

    const query = this.supabase
      .from('surveys')
      .select('id, title, category, ends_at')
      .order('created_at', { ascending: false });

    const { data, error } = await (status === 'active'
      ? query.or(`ends_at.is.null,ends_at.gt.${now}`)
      : query.lte('ends_at', now));

    if (error) {
      throw error;
    }

    return data ?? [];
  }
  async publishSurvey(survey: SurveyDraft): Promise<string> {
    const { data, error } = await this.supabase.rpc('publish_survey', {
      p_title: survey.title,
      p_description: survey.description,
      p_category: survey.category,
      p_ends_at: survey.ends_at,
      p_questions: survey.questions,
    });

    if (error) {
      throw error;
    }

    if (typeof data !== 'string') {
      throw new Error('No survey ID returned.');
    }

    return data;
  }
}
