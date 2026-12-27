import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';

export const PLAYER_TAG = 'platform-video-player';

// Loads the <platform-video-player> web component (platform-training-react) once, on first use
@Injectable({
  providedIn: 'root'
})
export class PlayerLoaderService {

  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    if (customElements.get(PLAYER_TAG)) {
      return Promise.resolve();
    }
    if (!this.loading) {
      this.loading = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.type = 'module';
        script.src = environment.PLAYER_URL;
        script.onerror = () => {
          this.loading = null;
          script.remove();
          reject(new Error('No se pudo cargar el reproductor'));
        };
        document.head.appendChild(script);
        customElements.whenDefined(PLAYER_TAG).then(() => resolve());
      });
    }
    return this.loading;
  }
}
