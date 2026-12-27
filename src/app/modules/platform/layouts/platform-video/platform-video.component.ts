import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { UserClassService } from '@platform-service/user-class.service';
import { UserCourseService } from '@platform-service/user-course.service';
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
        this.userClassModel.set(loaded);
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
        this.userClassModel.set(list.find((x) => x.idClass === this.idClass()));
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

  // Keep the class list in sync when the player saves progress
  onProgressChange(model: UserClassModel) {
    this.listUserClassModel.set(
      this.listUserClassModel().map((x) => (x.idClass === model.idClass ? { ...model } : x))
    );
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
