import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { TokenService } from '@auth-service/token.service';

@Injectable({
  providedIn: 'root'
})
export class RedirectGuard implements CanActivate {

constructor(
  private tokenService: TokenService,
  private router: Router
){}

  // Already logged in (access or refresh token still valid): skip the login page
  canActivate(): boolean | UrlTree {
    if (this.tokenService.isValidToken() || this.tokenService.isValidRefreshToken()) {
      return this.router.parseUrl('/platform/home')
    }
    return true
  }

}
