import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { UserCourseModel } from '@platform-model/user-course.model';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';

@Component({
  selector: 'app-info-course',
  templateUrl: './info-course.component.html',
  styleUrls: ['./info-course.component.scss']
})
export class InfoCourseComponent{
  @Input() userCourseModel: UserCourseModel | undefined = undefined;

  get summary(): ProgressSummary {
    return LearningProgressService.summarize(this.userCourseModel?.userClassModelList);
  }

  get statusLabel(): string {
    const c = this.userCourseModel;
    return LearningProgressService.statusLabel(this.summary.advance, !!(c?.begin || c?.progress));
  }

  constructor(
    private router: Router
  ) { }

  onStartCourse() {
    // Resume at the first unfinished class (TAG entries are section dividers)
    const classes = (this.userCourseModel?.userClassModelList || []).filter(c => c.typeClass !== 'TAG');
    const target = classes.find(c => !c.finalized) || classes[0];
    if (target) {
      this.router.navigate(['/platform/class', target.idClass], { queryParams: { idCourse: this.userCourseModel?.idCourse } });
    }
  }

  onTakeExam() {
    const idCourse = this.userCourseModel?.idCourse;
    if (idCourse) {
      this.router.navigate(['/platform/exam-preview', idCourse]);
    }
  }

}
