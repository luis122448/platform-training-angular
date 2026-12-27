import { Component } from '@angular/core';
import { faGithub, faLinkedin, faWhatsapp, faTelegram } from '@fortawesome/free-brands-svg-icons';
import { faFolderOpen, faLayerGroup, faChartLine, faStopwatch, faCirclePlay } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {

  faGitHub = faGithub;
  faLinkedin = faLinkedin;
  faWhatsapp = faWhatsapp;
  faTelegram = faTelegram;
  faFolderOpen = faFolderOpen;

  year = new Date().getFullYear();
  version = '1.0';

  features = [
    { icon: faCirclePlay, label: 'Modules, courses and video classes' },
    { icon: faChartLine, label: 'Progress tracking and resume' },
    { icon: faStopwatch, label: 'Timed exams with instant results' },
    { icon: faLayerGroup, label: 'Spring Boot + Angular + PostgreSQL stack' },
  ];

  techs = [
    { label: 'Angular', icon: 'assets/svg/angular-icon.svg', repo: 'https://github.com/luis122448/platform-training-angular' },
    { label: 'Spring Boot', icon: 'assets/svg/springio-icon.svg', repo: 'https://github.com/luis122448/platform-training-springboot' },
    { label: 'PostgreSQL', icon: 'assets/svg/postgresql-icon.svg', repo: 'https://github.com/luis122448/platform-training-postgres' },
  ];
}
