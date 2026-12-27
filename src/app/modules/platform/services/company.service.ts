import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';
import { ApiResponseObject } from '@platform-model/api-response.model';
import { CompanyProfileModel } from '@platform-model/company-profile.model';

// Company profile of the signed-in user (silent read, cached for the session)
@Injectable({
  providedIn: 'root'
})
export class CompanyService {

  private profile$?: Observable<CompanyProfileModel | null>;

  constructor(private httpClient: HttpClient) { }

  getProfile(): Observable<CompanyProfileModel | null> {
    if (!this.profile$) {
      const context = new HttpContext().set(SKIP_LOADER, true).set(SKIP_ERROR_DIALOG, true);
      this.profile$ = this.httpClient.get<ApiResponseObject<CompanyProfileModel>>(`${environment.API_URL}/company/profile`, { context }).pipe(
        map(r => r.status > 0 ? r.object : null),
        catchError(() => of(null)),
        shareReplay(1)
      );
    }
    return this.profile$;
  }
}
