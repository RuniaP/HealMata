import type { CheckinAnswers } from '../types';
import { activeQuestions, type CheckinQuestion } from './healthMeta';

/**
 * Nguồn câu hỏi của lượt AI hỏi thăm. Hiện là bộ câu hỏi cơ bản cố định (có nhánh theo câu trả lời).
 * Khi áp dụng AI thật, thay nguồn này bằng nguồn lấy câu hỏi từ server (AI chọn hoặc hỏi thêm theo đáp án đã có)
 * mà không phải đổi giao diện: màn hình chỉ cần danh sách câu hỏi hiện hành và các đáp án đã chọn.
 */
export type CheckinQuestionSource = {
  getQuestions: (answers: CheckinAnswers) => CheckinQuestion[];
};

export const staticQuestionSource: CheckinQuestionSource = { getQuestions: activeQuestions };
