export interface SurveyDetailData {
  id: string;
  title: string;
  description: string | null;
  category: string;
  ends_at: string | null;
  questions: QuestionData[];
}

export interface QuestionData {
  id: string;
  title: string;
  position: number;
  allow_multiple: boolean;
  question_options: OptionData[];
}

export interface OptionData {
  id: string;
  label: string;
  position: number;
}

export interface SurveyResult {
  option_id: string;
  votes: number;
  percentage: number;
}
