import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Dialog } from '@angular/cdk/dialog';
import { Router } from '@angular/router';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { Mensaje } from '@shared-model/mensaje.model';
import { TokenService } from '@auth-service/token.service';
import { SKIP_ERROR_DIALOG } from './http-context';

// Single place that reports transport/HTTP errors. Business errors (HTTP 200 with status < 0)
// are handled by each component, so components must not open a dialog on `error`.
@Injectable()
export class ErrorInterceptor implements HttpInterceptor {

  private dialogOpen = false;

  constructor(
    private dialog: Dialog,
    private router: Router,
    private tokenService: TokenService
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) {
          this.tokenService.removeToken();
          this.tokenService.removeRefreshToken();
          if (!this.router.url.startsWith('/auth')) {
            this.router.navigate(['/auth/login']);
          }
        }
        if (!request.context.get(SKIP_ERROR_DIALOG)) {
          this.showDialog(this.toMessage(err));
        }
        return throwError(() => err);
      })
    );
  }

  private toMessage(err: HttpErrorResponse): Mensaje {
    const body = err.error;
    if (body && typeof body === 'object' && body.message && typeof body.status === 'number' && body.status < 0) {
      return body;
    }
    switch (err.status) {
      case 0:
        return { status: -3, message: 'No se pudo conectar con el servidor', logMessage: err.message };
      case 401:
        return { status: -1, message: 'Sesion expirada, vuelva a iniciar sesion', logMessage: body?.logMessage || err.message };
      case 403:
        return { status: -1, message: 'No tiene permisos para realizar esta accion', logMessage: body?.logMessage || err.message };
      default:
        return { status: -3, message: body?.message || 'Ha ocurrido un error inesperado', logMessage: body?.logMessage || err.message };
    }
  }

  private showDialog(data: Mensaje) {
    if (this.dialogOpen) {
      return;
    }
    this.dialogOpen = true;
    this.dialog.open(DialogErrorAlertComponent, { width: '400px', data })
      .closed.subscribe(() => this.dialogOpen = false);
  }
}
