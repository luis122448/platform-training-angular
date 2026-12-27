import { Dialog } from '@angular/cdk/dialog';
import { Component, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UserModuleModel } from '@platform-model/user-module.model';
import { UserModuleService } from '@platform-service/user-module.service';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';
import { forkJoin, map } from 'rxjs';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

@Component({
  selector: 'app-platform-module',
  templateUrl: './platform-module.component.html',
  styleUrls: ['./platform-module.component.scss']
})
export class PlatformModuleComponent {

  userModuleModel = signal<UserModuleModel | undefined>(undefined);
  idModule = signal<number>(0);
  courseProgress = signal<Record<number, ProgressSummary>>({});

  constructor(
    private userModuleService: UserModuleService,
    private activatedRoute: ActivatedRoute,
    private dialog: Dialog,
    private progressService: LearningProgressService,
  ) {
    this.activatedRoute.params.subscribe((params) => {
      this.idModule.set(+params['idModule'] || 0);
      this.loadModule();
    });
  }

  private loadModule() {
    this.userModuleModel.set(undefined);
    this.courseProgress.set({});
    if (!this.idModule()) {
      return;
    }
    this.userModuleService.getFindByModule(this.idModule()).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data.status <= 0 ? data : { status: 0, message: 'No se encontro el modulo' },
          });
          return;
        }
        this.userModuleModel.set({
          ...data.object,
          userCourseModelList: data.object.userCourseModelList || [],
        });
        this.loadCourseProgress();
      },
      error: () => { },
    });
  }

  // The module payload carries no per-course advance, so derive it from each course's classes
  private loadCourseProgress() {
    const courses = this.userModuleModel()?.userCourseModelList || [];
    if (!courses.length) {
      return;
    }
    forkJoin(courses.map(c => this.progressService.getClasses(c.idCourse).pipe(
      map(classes => [c.idCourse, LearningProgressService.summarize(classes)] as const)
    ))).subscribe(entries => {
      this.courseProgress.set(Object.fromEntries(entries));
    });
  }

}
