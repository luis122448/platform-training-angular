import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {

  // Same presentation as Smart-Shell's footer stack (icons from assets/svg/<tag>-icon.svg)
  stackTechs = [
    { tag: 'angular', label: 'Angular' },
    { tag: 'springio', label: 'Spring Boot' },
    { tag: 'postgresql', label: 'PostgreSQL' },
    { tag: 'docker', label: 'Docker' },
    { tag: 'kubernetes', label: 'Kubernetes' },
  ];

}
