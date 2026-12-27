import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor
} from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';
import { TokenService } from '@auth-service/token.service';
import { AuthService } from '@auth-service/auth.service';

import { CHECK_TOKEN } from './http-context';

export { CHECK_TOKEN, checkToken, uncheckToken } from './http-context';

@Injectable()
export class TokenInterceptor implements HttpInterceptor {

  constructor(
    private tokenService: TokenService,
    private authService: AuthService
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // Auth endpoints (login, verify-code, refresh-token) are sent untouched
    if (!request.context.get(CHECK_TOKEN)) {
      return next.handle(request);
    }
    if (this.tokenService.isValidToken()) {
      return this.addToken(request, next);
    }
    if (this.tokenService.isValidRefreshToken()) {
      return this.authService.refreshTokens().pipe(
        switchMap(() => this.addToken(request, next))
      );
    }
    return next.handle(request);
  }

  private addToken(request: HttpRequest<unknown>, next: HttpHandler){
    const accessToken = this.tokenService.getToken()
    if (accessToken) {
      return next.handle(request.clone({
        headers: request.headers.set('Authorization', `Bearer ${accessToken}`)
      }))
    }
    return next.handle(request)
  }
}
