import { Injectable } from '@angular/core';
import { setCookie, getCookie, removeCookie } from 'typescript-cookie';
import jwt_decode, { JwtPayload } from "jwt-decode";
import { ApiResponseObject } from '@platform-model/api-response.model';

// Dedicated names so tokens don't collide with other apps served on the same host
const TOKEN_KEY = 'token-platform-training';
const REFRESH_TOKEN_KEY = 'token-refresh-platform-training';

@Injectable({
  providedIn: 'root'
})
export class TokenService {

  constructor() { }

  saveToken(token: string){
    setCookie(TOKEN_KEY, token, { expires: 365, path: '/' })
  }

  getToken(){
    return getCookie(TOKEN_KEY)
  }

  removeToken(){
    removeCookie(TOKEN_KEY, { path: '/' })
  }

  saveRefreshToken(token: string){
    setCookie(REFRESH_TOKEN_KEY, token, { expires: 365, path: '/' })
  }

  getRefreshToken(){
    return getCookie(REFRESH_TOKEN_KEY)
  }

  removeRefreshToken(){
    removeCookie(REFRESH_TOKEN_KEY, { path: '/' })
  }

  isValidToken() {
    return this.isNotExpired(this.getToken());
  }

  isValidRefreshToken() {
    return this.isNotExpired(this.getRefreshToken());
  }

  private isNotExpired(token: string | undefined): boolean {
    if (!token) {
      return false;
    }
    try {
      const decodeToken = jwt_decode<JwtPayload>(token);
      if (decodeToken?.exp) {
        return decodeToken.exp * 1000 > Date.now();
      }
    } catch {
      return false;
    }
    return false;
  }

  isValidRefreshTokenAdvanced(): ApiResponseObject<boolean> {
    const valid = this.isValidRefreshToken();
    return {
      status: valid ? 1 : -3,
      message: valid ? 'Token de Refresco Valido' : 'Sesion expirada, vuelva a iniciar sesion',
      logMessage: valid ? 'Token de Refresco Valido' : 'Token de Refresco no encontrado o expirado',
      logUser: 'System',
      logTime: new Date(),
      object: valid,
    };
  }

}
