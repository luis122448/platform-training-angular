import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { ApiResponseList, ApiResponseObject } from '@platform-model/api-response.model';
import { UserClassModel, UserClassProgressModel } from '@platform-model/user-class.model';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';

@Injectable({
  providedIn: 'root'
})
export class UserClassService {

  API_URL = environment.API_URL;
  PATH_URL = '/users-class';

  constructor(
    private httpCliente: HttpClient
  ) { }

  getFindByClass(idClass: number) {
    const httpParams = new HttpParams().set('idClass', idClass.toString());
    return this.httpCliente.get<ApiResponseObject<UserClassModel>>(`${this.API_URL}${this.PATH_URL}/by-class`, { params: httpParams });
  }

  getFindByCourse(idCourse: number) {
    const httpParams = new HttpParams().set('idCourse', idCourse.toString());
    return this.httpCliente.get<ApiResponseList<UserClassModel>>(`${this.API_URL}${this.PATH_URL}/by-course`, { params: httpParams });
  }

  postGenerateByCourse(idCourse: number, idUser: number) {
    const httpParams = new HttpParams().set('idCourse', idCourse.toString()).set('idUser', idUser.toString());
    return this.httpCliente.post<ApiResponseList<UserClassModel>>(`${this.API_URL}${this.PATH_URL}/by-course`, {}, { params: httpParams });
  }

  // Progress saves run in the background: no spinner and no error dialog
  putUpdate(idClass: number, data: UserClassProgressModel){
    const httpParams = new HttpParams().set('idClass', idClass.toString());
    const context = new HttpContext().set(SKIP_LOADER, true).set(SKIP_ERROR_DIALOG, true);
    return this.httpCliente.put<ApiResponseObject<UserClassModel>>(`${this.API_URL}${this.PATH_URL}`, data, { params: httpParams, context });
  }

}
