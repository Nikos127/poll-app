import { Injectable } from '@angular/core';
import { createClient } from '@supabase/supabase-js';

export interface SurveyPreview {
  id: string;
  title: string;
  category: string;
  ends_at: string | null;
}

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
}
