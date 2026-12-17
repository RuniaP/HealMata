import type { CheckinAnswers } from '../types';
import { activeQuestions, type CheckinQuestion } from './healthMeta';

/** Nguồn câu hỏi của lượt AI hỏi thăm. */
export type CheckinQuestionSource = {
  getQuestions: (answers: CheckinAnswers) => CheckinQuestion[];
};

export const staticQuestionSource: CheckinQuestionSource = { getQuestions: activeQuestions };
