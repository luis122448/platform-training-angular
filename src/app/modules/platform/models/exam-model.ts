export interface ExamModel {
  idCompany: number;
  idExam: number;
  idCourse: number;
  courseTitle: string;
  courseUrlIcon: string;
  typeExam: string;
  title: string;
  description: string;
  markdownContent: string;
  numberQuestions: number;
  time: number;
  minScore: number;
  maxAttempts: number;
}

export interface ExamAlternativeModel {
  idAnswer: number;
  text: string;
}

export interface ExamQuestionModel {
  idExam: number;
  idQuestion: number;
  typeQuestion: string;
  position: number;
  question: string;
  alternatives: ExamAlternativeModel[];
  score: number;
}

export interface ExamAnswerModel {
  idQuestion: number;
  idAnswer: number;
}

export interface ExamSubmitModel {
  startAt: string;
  answers: ExamAnswerModel[];
}

export interface ExamQuestionResultModel {
  idQuestion: number;
  question: string;
  idAnswer: number | null;
  answer: string | null;
  idCorrectAnswer: number;
  correctAnswer: string;
  correct: boolean;
}

export interface ExamResultModel {
  idExam: number;
  attempt: number;
  score: number;
  maxScore: number;
  minScore: number;
  maxAttempts: number;
  correctAnswers: number;
  totalQuestions: number;
  approved: boolean;
  startAt: string | number[];
  finishAt: string | number[];
  results?: ExamQuestionResultModel[];
}
