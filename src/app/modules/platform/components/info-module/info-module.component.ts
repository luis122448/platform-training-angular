import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { UserModuleModel } from '@platform-model/user-module.model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';

@Component({
  selector: 'app-info-module',
  templateUrl: './info-module.component.html',
  styleUrls: ['./info-module.component.scss']
})
export class InfoModuleComponent {

  @Input() userModuleModel: UserModuleModel | undefined;
  @Input() courseProgress: Record<number, ProgressSummary> = {};

  constructor(
    private router: Router
  ) {
  }

  get courses(): UserCourseModel[] {
    return this.userModuleModel?.userCourseModelList || [];
  }

  // Derived from the classes when loaded; falls back to the backend value
  courseAdvance(item: UserCourseModel): number {
    const summary = this.courseProgress[item.idCourse];
    if (item.finalized) {
      return 100;
    }
    return summary ? summary.advance : Math.round(Number(item.advance) || 0);
  }

  courseStatus(item: UserCourseModel): string {
    return LearningProgressService.statusLabel(this.courseAdvance(item), !!(item.begin || item.progress));
  }

  get moduleAdvance(): number {
    const courses = this.courses;
    if (this.userModuleModel?.finalized) {
      return 100;
    }
    if (!courses.length) {
      return Math.round(Number(this.userModuleModel?.advance) || 0);
    }
    return Math.round(courses.reduce((acc, c) => acc + this.courseAdvance(c), 0) / courses.length);
  }

  get moduleStarted(): boolean {
    const m = this.userModuleModel;
    return !!(m?.begin || m?.progress) || this.moduleAdvance > 0;
  }

  get moduleStatus(): string {
    return LearningProgressService.statusLabel(this.moduleAdvance, this.moduleStarted);
  }

  onStartModule() {
    // First unfinished course, or the first one when everything is done
    const target = this.courses.find(c => this.courseAdvance(c) < 100) || this.courses[0];
    if (target) {
      this.router.navigate(['/platform/course', target.idCourse]);
    }
  }

}
