import { Component, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CookieService } from 'ngx-cookie-service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'platform-training';

  constructor(private cookieService: CookieService) {
    this.applyInitialTheme();
  }

  /**
   * Theme at startup: the user's saved choice (cookie 'dark', set by the switcher inside
   * the app) or, when there is none, the browser / OS preference, which is also followed
   * live until the user picks a theme.
   */
  private applyInitialTheme() {
    const root = inject(DOCUMENT).documentElement;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = (dark: boolean) => root.classList.toggle('dark', dark);
    const saved = this.cookieService.get('dark');
    if (saved === 'true' || saved === 'false') {
      apply(saved === 'true');
      return;
    }
    apply(media?.matches ?? false);
    media?.addEventListener('change', (e) => {
      if (!this.cookieService.check('dark')) {
        apply(e.matches);
      }
    });
  }
}
