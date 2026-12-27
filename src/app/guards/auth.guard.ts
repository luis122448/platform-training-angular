import { Dialog } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '@auth-service/auth.service';
import { TokenService } from '@auth-service/token.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { Observable, map, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private tokenService: TokenService,
    private authService: AuthService,
    private router: Router,
    private dialog: Dialog
  ){}

  canActivate(): Observable<boolean | UrlTree> {
    if (this.tokenService.isValidToken()) {
      return of(true);
    }
    // Access token expired: try to renew it with the refresh token
    const hadSession = !!this.tokenService.getRefreshToken();
    return this.authService.refreshTokens().pipe(
      map(ok => ok ? true : this.reject(hadSession))
    );
  }

  private reject(hadSession: boolean): UrlTree {
    if (hadSession) {
      this.dialog.open(DialogErrorAlertComponent, {
        width: '400px',
        data: { status: -1, message: 'Sesion expirada, vuelva a iniciar sesion' }
      })
    }
    this.authService.postLogout()
    return this.router.parseUrl('/auth/login')
  }

}
