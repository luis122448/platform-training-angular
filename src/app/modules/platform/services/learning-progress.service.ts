import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';
import { ApiResponseList, ApiResponseObject } from '@platform-model/api-response.model';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserModuleModel } from '@platform-model/user-module.model';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';
import { ProgressSummaryModel } from '@platform-model/progress-summary.model';

export interface ProgressSummary {
  advance: number;
  total: number;
  finished: number;
}

// Silent reads used to decorate pages with progress (no spinner, no error dialog)
@Injectable({
  providedIn: 'root'
})
export class LearningProgressService {

  API_URL = environment.API_URL;

  constructor(private httpClient: HttpClient) { }

  private get context() {
    return new HttpContext().set(SKIP_LOADER, true).set(SKIP_ERROR_DIALOG, true);
  }

  getModule(idModule: number): Observable<UserModuleModel | null> {
    const params = new HttpParams().set('idModule', idModule.toString());
    return this.httpClient.get<ApiResponseObject<UserModuleModel>>(`${this.API_URL}/module/by-module`, { params, context: this.context }).pipe(
      map(r => r.status > 0 ? r.object : null),
      catchError(() => of(null))
    );
  }

  // Home: overall/module/course progress and the class to resume (computed by the backend)
  getSummary(): Observable<ProgressSummaryModel | null> {
    return this.httpClient.get<ApiResponseObject<ProgressSummaryModel>>(`${this.API_URL}/module/progress`, { context: this.context }).pipe(
      map(r => r.status > 0 ? r.object : null),
      catchError(() => of(null))
    );
  }

  getClasses(idCourse: number): Observable<UserClassModel[]> {
    const params = new HttpParams().set('idCourse', idCourse.toString());
    return this.httpClient.get<ApiResponseList<UserClassModel>>(`${this.API_URL}/users-class/by-course`, { params, context: this.context }).pipe(
      map(r => r.status > 0 ? (r.list || []) : []),
      catchError(() => of([]))
    );
  }

  getExam(idCourse: number): Observable<ExamModel | null> {
    const params = new HttpParams().set('idCourse', idCourse.toString());
    return this.httpClient.get<ApiResponseObject<ExamModel>>(`${this.API_URL}/exam/by-course`, { params, context: this.context }).pipe(
      map(r => r.status > 0 ? r.object : null),
      catchError(() => of(null))
    );
  }

  getAttempts(idExam: number): Observable<ExamResultModel[]> {
    const params = new HttpParams().set('idExam', idExam.toString());
    return this.httpClient.get<ApiResponseList<ExamResultModel>>(`${this.API_URL}/exam/attempts`, { params, context: this.context }).pipe(
      map(r => r.status > 0 ? (r.list || []) : []),
      catchError(() => of([]))
    );
  }

  // Percent shown for a class: 100 only once completed (>= 90 % watched), otherwise floored
  static classPercent(c: UserClassModel | null | undefined): number {
    if (!c) {
      return 0;
    }
    if (c.completed || c.finalized) {
      return 100;
    }
    return LearningProgressService.percent(c.progressPercent ?? c.advance, false);
  }

  // Backend percents (course/module advance) for display: never 100 before it is really completed
  static percent(value: number | null | undefined, done: boolean): number {
    if (done) {
      return 100;
    }
    return Math.max(0, Math.min(99, Math.floor(Number(value) || 0)));
  }

  // Same rule as the backend (course = mean percent of its lessons; TAG rows are section dividers).
  // Used to update the class page instantly after a save; pages otherwise show the backend advance.
  static summarize(classes: UserClassModel[] | null | undefined): ProgressSummary {
    const videos = (classes || []).filter(c => c.typeClass !== 'TAG' && c.typeClass !== 'SEPARATOR');
    if (!videos.length) {
      return { advance: 0, total: 0, finished: 0 };
    }
    const finished = videos.filter(c => c.completed || c.finalized).length;
    const sum = videos.reduce((acc, c) => acc + ((c.completed || c.finalized) ? 100 : Math.min(100, Number(c.progressPercent ?? c.advance) || 0)), 0);
    return {
      advance: LearningProgressService.percent(sum / videos.length, finished === videos.length),
      total: videos.length,
      finished,
    };
  }

  // Backend LocalDateTime (ISO string or [y, m, d, h, mi, s]) -> epoch ms; 0 when missing
  static time(value: string | number[] | null | undefined): number {
    if (!value) {
      return 0;
    }
    if (Array.isArray(value)) {
      const [y, m = 1, d = 1, h = 0, mi = 0, s = 0] = value;
      return new Date(y, m - 1, d, h, mi, s).getTime();
    }
    return new Date(value).getTime() || 0;
  }

  static statusLabel(advance: number, started: boolean): string {
    if (advance >= 100) {
      return 'Finalizado';
    }
    return started || advance > 0 ? 'En progreso' : 'No iniciado';
  }

}
