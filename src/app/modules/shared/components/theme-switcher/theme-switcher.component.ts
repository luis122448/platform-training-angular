import { Component, OnInit, HostListener, Renderer2, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { DOCUMENT, NgClass, CommonModule } from '@angular/common';
import { faSun, faMoon } from '@fortawesome/free-solid-svg-icons';
import { GlobalStatusService } from '@platform-service/global-status.service';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { CookieService } from 'ngx-cookie-service';

@Component({
  selector: 'app-theme-switcher',
  templateUrl: './theme-switcher.component.html',
  styleUrls: ['./theme-switcher.component.scss']
})
export class ThemeSwitcherComponent{

  @Input() openSidebar: boolean = false;
  faSun = faSun
  faMoon = faMoon
  isDark = true;
  isOpenSidebar = false;
  renderer = inject(Renderer2);
  document = inject(DOCUMENT);

  constructor(
    private globalStatusService: GlobalStatusService,
    private defaultValuesService: DefaultValuesService,
    private cookieService: CookieService
  ){
    // The theme was already applied at startup (saved choice or browser preference)
    this.isDark = this.document.documentElement.classList.contains('dark');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if(changes['openSidebar']){
      this.isOpenSidebar = changes['openSidebar'].currentValue;
    }
  }

  onChange(change: boolean){
    if(change){
      this.isDark = !this.isDark;
      // Site-wide cookie so the choice applies on every route
      this.cookieService.set('dark', this.isDark.toString(), { expires: 365, path: '/' })
    }

    if (this.isDark) {
      this.renderer.addClass(this.document.body.parentElement, 'dark');
    } else {
      this.renderer.removeClass(this.document.body.parentElement, 'dark');
    }
  }
}
