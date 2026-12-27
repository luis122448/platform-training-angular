import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { NgxSpinnerService } from 'ngx-spinner';
import { finalize } from 'rxjs/operators';
import { SKIP_LOADER } from './http-context';

@Injectable()
export class LoaderInterceptor implements HttpInterceptor {

  private pending = 0;

  constructor(
    private NgxSpinnerService: NgxSpinnerService
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (request.context.get(SKIP_LOADER)) {
      return next.handle(request);
    }
    // Keep the spinner until the last concurrent request finishes
    this.pending++;
    this.NgxSpinnerService.show();
    return next.handle(request).pipe(
      finalize(() => {
        this.pending = Math.max(0, this.pending - 1);
        if (this.pending === 0) {
          this.NgxSpinnerService.hide();
        }
      })
    );
  }
}
