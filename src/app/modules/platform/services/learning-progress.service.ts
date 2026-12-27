import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';
import { ApiResponseList, ApiResponseObject } from '@platform-model/api-response.model';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserModuleModel } from '@platform-model/user-module.model';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';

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

  // Course progress = mean advance of its video classes (TAG rows are section dividers)
  static summarize(classes: UserClassModel[] | null | undefined): ProgressSummary {
    const videos = (classes || []).filter(c => c.typeClass !== 'TAG');
    if (!videos.length) {
      return { advance: 0, total: 0, finished: 0 };
    }
    const sum = videos.reduce((acc, c) => acc + (c.finalized ? 100 : Math.min(100, Number(c.advance) || 0)), 0);
    return {
      advance: Math.round(sum / videos.length),
      total: videos.length,
      finished: videos.filter(c => c.finalized).length,
    };
  }

  static statusLabel(advance: number, started: boolean): string {
    if (advance >= 100) {
      return 'Finalizado';
    }
    return started || advance > 0 ? 'En progreso' : 'No iniciado';
  }

}
