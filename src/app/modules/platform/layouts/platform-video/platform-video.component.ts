import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { UserClassService } from '@platform-service/user-class.service';
import { UserCourseService } from '@platform-service/user-course.service';
import { LearningProgressService } from '@platform-service/learning-progress.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

@Component({
  selector: 'app-platform-video',
  templateUrl: './platform-video.component.html',
  styleUrls: ['./platform-video.component.scss'],
})
export class PlatformVideoComponent implements OnInit {
  listUserClassModel = signal<UserClassModel[]>([]);
  idCourse = signal<number>(0);
  idClass = signal<number>(0);
  userCourseModel = signal<UserCourseModel | undefined>(undefined);
  userClassModel = signal<UserClassModel | undefined>(undefined);
  countClass = signal<number>(0);
  // 1-based position among real classes (TAG rows are section headers)
  classNumber = computed(() => {
    const index = this.listUserClassModel().filter((x) => x.typeClass !== 'TAG').findIndex((x) => x.idClass === this.idClass());
    return index >= 0 ? index + 1 : 0;
  });
  // Next real class (TAG rows are section headers)
  nextClass = computed(() => {
    const list = this.listUserClassModel();
    const index = list.findIndex((x) => x.idClass === this.idClass());
    return index < 0 ? undefined : list.slice(index + 1).find((x) => x.typeClass !== 'TAG' && x.typeClass !== 'SEPARATOR');
  });
  // Recomputed locally after each save with the backend rule, so the page reacts instantly
  courseAdvance = computed(() => {
    const classes = this.listUserClassModel();
    return classes.length
      ? LearningProgressService.summarize(classes).advance
      : LearningProgressService.percent(this.userCourseModel()?.advance, !!this.userCourseModel()?.finalized);
  });
  openSidebar = false;

  constructor(
    private userCourseService: UserCourseService,
    private userClassService: UserClassService,
    private dialog: Dialog,
    private activatedRoute: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((params) => {
      const idClass = +(params.get('idClass') || 0);
      this.idClass.set(idClass);
      const loaded = this.listUserClassModel().find((x) => x.idClass === idClass);
      if (loaded) {
        if (!this.skipSectionRow(loaded)) {
          this.userClassModel.set(loaded);
        }
      } else {
        this.loadClass(idClass);
      }
    });
  }

  // The class route carries no course id: resolve it from the class itself
  private loadClass(idClass: number) {
    if (!idClass) {
      return;
    }
    this.userClassService.getFindByClass(idClass).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.showError(data.status <= 0 ? data : { status: 0, message: 'No se encontro la clase' });
          return;
        }
        const idCourse = Number(data.object.idCourse) || +(this.activatedRoute.snapshot.queryParamMap.get('idCourse') || 0);
        if (!idCourse) {
          this.userClassModel.set(data.object);
          this.showError({ status: -1, message: 'No se pudo determinar el curso de la clase' });
          return;
        }
        this.loadCourse(idCourse);
      },
      error: () => { },
    });
  }

  private loadCourse(idCourse: number) {
    this.idCourse.set(idCourse);
    this.userCourseService.getFindByCourse(idCourse).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          this.showError(data);
          return;
        }
        this.userCourseModel.set(data.object);
      },
      error: () => { },
    });
    this.userClassService.getFindByCourse(idCourse).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          this.showError(data);
          return;
        }
        const list = data.list || [];
        this.listUserClassModel.set(list);
        this.countClass.set(list.filter((x) => x.typeClass !== 'TAG').length);
        const current = list.find((x) => x.idClass === this.idClass());
        if (!current || !this.skipSectionRow(current)) {
          this.userClassModel.set(current);
        }
      },
      error: () => { },
    });
  }

  // $event: -1 previous, +1 next (skipping TAG dividers)
  changeClass($event: number) {
    const list = this.listUserClassModel();
    let index = list.findIndex((x) => x.idClass === this.idClass());
    if (index < 0) {
      return;
    }
    do {
      index += $event;
    } while (index >= 0 && index < list.length && list[index].typeClass === 'TAG');
    if (index >= 0 && index < list.length) {
      this.goToClass(list[index]);
    }
  }

  changeSpecificClass($event: number) {
    const target = this.listUserClassModel().find((x) => x.idClass === $event);
    if (target) {
      this.goToClass(target);
    }
  }

  // Keep the class list (and the current class) in sync when the player saves progress
  onProgressChange(model: UserClassModel) {
    const merge = (x: UserClassModel) => ({ ...x, ...this.progressFields(model) });
    this.listUserClassModel.set(
      this.listUserClassModel().map((x) => (x.idClass === model.idClass ? merge(x) : x))
    );
    const current = this.userClassModel();
    if (current?.idClass === model.idClass) {
      this.userClassModel.set(merge(current));
    }
  }

  onGoNext() {
    const next = this.nextClass();
    if (next) {
      this.goToClass(next);
    }
  }

  private progressFields(model: UserClassModel): Partial<UserClassModel> {
    const { begin, progress, finalized, advance, requiredTime, lastPositionSeconds, watchedRanges, watchedSeconds,
      progressPercent, completed, completedAt, lastWatchedAt } = model;
    return Object.fromEntries(Object.entries({ begin, progress, finalized, advance, requiredTime, lastPositionSeconds,
      watchedRanges, watchedSeconds, progressPercent, completed, completedAt, lastWatchedAt })
      .filter(([, v]) => v !== undefined)) as Partial<UserClassModel>;
  }

  // A section title (TAG) is not a class: a direct link to one opens the first class of that section
  private skipSectionRow(row: UserClassModel): boolean {
    if (row.typeClass !== 'TAG') {
      return false;
    }
    const list = this.listUserClassModel();
    const index = list.findIndex((x) => x.idClass === row.idClass);
    const target = list.slice(index + 1).find((x) => x.typeClass !== 'TAG')
      ?? list.slice(0, index).reverse().find((x) => x.typeClass !== 'TAG');
    if (!target) {
      return false;
    }
    this.idClass.set(target.idClass);
    this.userClassModel.set(target);
    this.router.navigate(['/platform/class', target.idClass], {
      queryParams: this.idCourse() ? { idCourse: this.idCourse() } : {},
      replaceUrl: true,
    });
    return true;
  }

  private goToClass(target: UserClassModel) {
    this.idClass.set(target.idClass);
    this.userClassModel.set(target);
    this.router.navigate(['/platform/class', target.idClass], {
      queryParams: this.idCourse() ? { idCourse: this.idCourse() } : {},
    });
  }

  private showError(data: any) {
    this.dialog.open(DialogErrorAlertComponent, {
      width: '400px',
      data,
    });
  }
}
