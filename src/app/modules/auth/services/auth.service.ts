import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { Observable, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';
import { ApiResponseAuth, AuthRespnseObject } from '@auth-model/auth.model';
import { TokenService } from './token.service';
import { uncheckToken } from '@interceptor/http-context';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  API_URL = environment.API_URL
  AUTH = '/auth'
  private refreshInFlight$: Observable<boolean> | null = null;

  constructor(
    private httpClient:HttpClient,
    private tokenService:TokenService
  ) { }

  // Response object is either {username, role, token, refreshToken} (NIVEL 0)
  // or {company, username, verifyCode} when a 2FA code is required.
  postLogin(company: string, username: string, password: string){
    return this.httpClient.post<ApiResponseAuth<any>>(`${this.API_URL}${this.AUTH}/login`,{
      company,
      username,
      password
    }, { context: uncheckToken() }).pipe(
      tap(data => this.storeTokens(data))
    )
  }

  postVerifyCode(company: string, username: string, verifyCode: string){
    return this.httpClient.post<ApiResponseAuth<AuthRespnseObject>>(`${this.API_URL}${this.AUTH}/verify-code`,{
      company,
      username,
      verifyCode
    }, { context: uncheckToken() }).pipe(
      tap(data => this.storeTokens(data))
    )
  }

  postRefreshToken(refreshToken: string){
    return this.httpClient.post<ApiResponseAuth<AuthRespnseObject>>(`${this.API_URL}${this.AUTH}/refresh-token`, {refreshToken}, { context: uncheckToken() })
    .pipe(
      tap(data => this.storeTokens(data))
    )
  }

  // Single shared refresh so parallel requests don't trigger several refresh calls
  refreshTokens(): Observable<boolean> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken || !this.tokenService.isValidRefreshToken()) {
      return of(false);
    }
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.postRefreshToken(refreshToken).pipe(
        map(() => this.tokenService.isValidToken()),
        catchError(() => {
          this.postLogout();
          return of(false);
        }),
        finalize(() => this.refreshInFlight$ = null),
        shareReplay(1)
      );
    }
    return this.refreshInFlight$;
  }

  postLogout(){
    this.tokenService.removeToken()
    this.tokenService.removeRefreshToken()
    localStorage.removeItem('metadata')
  }

  private storeTokens(data: ApiResponseAuth<any>) {
    if (data?.status >= 0 && data.object?.token && data.object?.refreshToken) {
      this.tokenService.saveToken(data.object.token)
      this.tokenService.saveRefreshToken(data.object.refreshToken)
    } else {
      this.postLogout()
    }
  }

}
