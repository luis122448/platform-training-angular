import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { UserCourseService } from '@platform-service/user-course.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

@Component({
  selector: 'app-platform-course',
  templateUrl: './platform-course.component.html',
  styleUrls: ['./platform-course.component.scss']
})
export class PlatformCourseComponent implements OnInit{

  userCourseModel = signal<UserCourseModel | undefined>(undefined);
  listUserClassModel = signal<UserClassModel[]>([]);
  idCourse = signal<number>(0);

  constructor(
    private userCourseService: UserCourseService,
    private activatedRoute: ActivatedRoute,
    private dialog: Dialog,
  ) { }

  ngOnInit(): void {
    this.activatedRoute.params.subscribe((params) => {
      this.idCourse.set(+params['idCourse'] || 0);
      this.loadCourse();
    });
  }

  private loadCourse() {
    if (!this.idCourse()) {
      return;
    }
    this.userCourseService.getFindByCourse(this.idCourse()).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data.status <= 0 ? data : { status: 0, message: 'No se encontro el curso' },
          });
          return;
        }
        this.userCourseModel.set(data.object);
        this.listUserClassModel.set(data.object.userClassModelList || []);
      },
      error: () => { },
    });
  }

}
