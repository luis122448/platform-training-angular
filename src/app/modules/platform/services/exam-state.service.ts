import { Injectable } from '@angular/core';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';

const EXAM_KEY = 'exam-current';
const RESULT_KEY = 'exam-last-result';

// Hands exam metadata (preview -> exam) and the submit result (exam -> result) between pages.
// Backed by sessionStorage so a page reload keeps working.
@Injectable({
  providedIn: 'root'
})
export class ExamStateService {

  setExam(exam: ExamModel) {
    sessionStorage.setItem(EXAM_KEY, JSON.stringify(exam));
  }

  getExam(idExam: number): ExamModel | undefined {
    const exam = this.read<ExamModel>(EXAM_KEY);
    return exam && exam.idExam === idExam ? exam : undefined;
  }

  setResult(result: ExamResultModel) {
    sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
  }

  getResult(idExam: number): ExamResultModel | undefined {
    const result = this.read<ExamResultModel>(RESULT_KEY);
    return result && result.idExam === idExam ? result : undefined;
  }

  private read<T>(key: string): T | undefined {
    try {
      const value = sessionStorage.getItem(key);
      return value ? JSON.parse(value) as T : undefined;
    } catch {
      return undefined;
    }
  }
}
