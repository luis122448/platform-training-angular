import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SKIP_ERROR_DIALOG, SKIP_LOADER } from '@interceptor/http-context';
import { MediaVideoModel } from '@platform-model/progress-summary.model';

// Hosted videos (platform-training-server): the same JWT authorizes /media-api, which returns a signed,
// short-lived HLS URL for the player
@Injectable({
  providedIn: 'root'
})
export class MediaService {

  MEDIA_API_URL = environment.MEDIA_API_URL;

  constructor(private httpClient: HttpClient) { }

  getVideo(idMediaVideo: string): Observable<MediaVideoModel | null> {
    const context = new HttpContext().set(SKIP_LOADER, true).set(SKIP_ERROR_DIALOG, true);
    return this.httpClient.get<MediaVideoModel>(`${this.MEDIA_API_URL}/videos/${encodeURIComponent(idMediaVideo)}`, { context }).pipe(
      map(video => video?.hlsUrl ? video : null),
      catchError(() => of(null))
    );
  }
}
