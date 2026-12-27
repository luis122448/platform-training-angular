import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { ApiResponseList, ApiResponseObject } from '@platform-model/api-response.model';
import { ClassProgressRequest, UserClassModel } from '@platform-model/user-class.model';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';
import { TokenService } from '@auth-service/token.service';

@Injectable({
  providedIn: 'root'
})
export class UserClassService {

  API_URL = environment.API_URL;
  PATH_URL = '/users-class';

  constructor(
    private httpCliente: HttpClient,
    private tokenService: TokenService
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

  // Player heartbeat: runs in the background, no spinner and no error dialog
  postProgress(body: ClassProgressRequest) {
    const context = new HttpContext().set(SKIP_LOADER, true).set(SKIP_ERROR_DIALOG, true);
    return this.httpCliente.post<ApiResponseObject<UserClassModel>>(`${this.API_URL}${this.PATH_URL}/progress`, body, { context });
  }

  // Last save while the page is being hidden/closed: fetch keepalive survives the unload
  sendProgressOnUnload(body: ClassProgressRequest): void {
    const token = this.tokenService.getToken();
    try {
      fetch(`${this.API_URL}${this.PATH_URL}/progress`, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      }).catch(() => { });
    } catch {
      // ignore: best effort
    }
  }

}
