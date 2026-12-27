import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiResponseList, ApiResponseObject } from '@platform-model/api-response.model';
import { ExamModel, ExamQuestionModel, ExamResultModel, ExamSubmitModel } from '@platform-model/exam-model';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ExamService {

  API_URL = environment.API_URL;
  PATH_URL = '/exam';

  constructor(
    private httpClient: HttpClient
  ) { }

  getByIdCourse(idCourse: number) {
    let params = new HttpParams().set('idCourse', idCourse.toString());
    return this.httpClient.get<ApiResponseObject<ExamModel>>(`${this.API_URL}${this.PATH_URL}/by-course`,{params});
  }

  getQuestions(idExam: number) {
    const params = new HttpParams().set('idExam', idExam.toString());
    return this.httpClient.get<ApiResponseList<ExamQuestionModel>>(`${this.API_URL}${this.PATH_URL}/questions`, { params });
  }

  postSubmit(idExam: number, body: ExamSubmitModel) {
    const params = new HttpParams().set('idExam', idExam.toString());
    return this.httpClient.post<ApiResponseObject<ExamResultModel>>(`${this.API_URL}${this.PATH_URL}/submit`, body, { params });
  }

  getAttempts(idExam: number) {
    const params = new HttpParams().set('idExam', idExam.toString());
    return this.httpClient.get<ApiResponseList<ExamResultModel>>(`${this.API_URL}${this.PATH_URL}/attempts`, { params });
  }

}
