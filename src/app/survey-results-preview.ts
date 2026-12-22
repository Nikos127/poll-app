import type { QuestionData, SurveyDetailData, SurveyResult } from './survey-detail.interface';

const PERCENTAGE_TOTAL = 100;

/** Includes the current unsaved selection in a local preview of the results. */
export function calculatePreviewResults(
  survey: SurveyDetailData,
  results: SurveyResult[],
  selectedOptions: Record<string, string[]>,
): SurveyResult[] {
  const savedVotes = new Map(results.map((result) => [result.option_id, result.votes]));
  return survey.questions.flatMap((question) =>
    previewQuestion(question, savedVotes, selectedOptions[question.id] ?? []),
  );
}

/** Recalculates the vote distribution for one question and its selected options. */
function previewQuestion(
  question: QuestionData,
  savedVotes: ReadonlyMap<string, number>,
  selectedOptions: string[],
): SurveyResult[] {
  const votes = question.question_options.map((option) => ({
    option_id: option.id,
    votes: (savedVotes.get(option.id) ?? 0) + Number(selectedOptions.includes(option.id)),
  }));
  const total = votes.reduce((sum, option) => sum + option.votes, 0);
  return votes.map((option) => ({ ...option, percentage: toPercentage(option.votes, total) }));
}

/** Calculates the rounded share of all votes, including an empty result. */
function toPercentage(votes: number, total: number): number {
  return total ? Math.round((votes / total) * PERCENTAGE_TOTAL) : 0;
}
