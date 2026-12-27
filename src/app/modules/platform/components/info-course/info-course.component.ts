import { Component, Input, OnChanges } from '@angular/core';
import { Router } from '@angular/router';
import { UserCourseModel } from '@platform-model/user-course.model';
import { UserClassModel } from '@platform-model/user-class.model';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';

@Component({
  selector: 'app-info-course',
  templateUrl: './info-course.component.html',
  styleUrls: ['./info-course.component.scss']
})
export class InfoCourseComponent implements OnChanges {
  @Input() userCourseModel: UserCourseModel | undefined = undefined;

  // Approved course exam -> the certificate is available
  hasCertificate = false;
  private checkedCourse = 0;

  ngOnChanges(): void {
    const idCourse = this.userCourseModel?.idCourse || 0;
    if (!idCourse || idCourse === this.checkedCourse) {
      return;
    }
    this.checkedCourse = idCourse;
    this.hasCertificate = false;
    this.learningProgressService.getExam(idCourse).subscribe(exam => {
      if (!exam) {
        return;
      }
      this.learningProgressService.getAttempts(exam.idExam).subscribe(attempts => {
        this.hasCertificate = attempts.some(a => a.approved);
      });
    });
  }

  onCertificate() {
    if (this.userCourseModel?.idCourse) {
      this.router.navigate(['/platform/certificate', this.userCourseModel.idCourse]);
    }
  }

  // Finished/total from the class list; the percent is the backend course advance (mean of its lessons)
  get summary(): ProgressSummary {
    const c = this.userCourseModel;
    const local = LearningProgressService.summarize(c?.userClassModelList);
    const advance = c?.advance !== undefined && c?.advance !== null
      ? LearningProgressService.percent(c.advance, !!c.finalized)
      : local.advance;
    return { ...local, advance };
  }

  get statusLabel(): string {
    const c = this.userCourseModel;
    return LearningProgressService.statusLabel(this.summary.advance, !!(c?.begin || c?.progress));
  }

  constructor(
    private router: Router,
    private learningProgressService: LearningProgressService
  ) { }

  onStartCourse() {
    // Resume the class watched most recently if unfinished, else the first unfinished class (TAG rows are dividers)
    const classes = (this.userCourseModel?.userClassModelList || []).filter(c => c.typeClass !== 'TAG' && c.typeClass !== 'SEPARATOR');
    const done = (c: UserClassModel) => !!(c.completed || c.finalized);
    const watched = classes.filter(c => !done(c) && c.lastWatchedAt)
      .sort((a, b) => LearningProgressService.time(b.lastWatchedAt) - LearningProgressService.time(a.lastWatchedAt))[0];
    const target = watched || classes.find(c => !done(c)) || classes[0];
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
