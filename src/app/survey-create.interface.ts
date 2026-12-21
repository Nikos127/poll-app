export interface SurveyDraft {
  title: string;
  description: string;
  category: string;
  ends_at: string | null;
  questions: QuestionDraft[];
}

export interface QuestionDraft {
  title: string;
  allow_multiple: boolean;
  options: string[];
}
