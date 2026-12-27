import { Dialog } from '@angular/cdk/dialog';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';
import { ExamService } from '@platform-service/exam.service';
import { ExamStateService } from '@platform-service/exam-state.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

@Component({
  selector: 'app-platform-exam-preview',
  templateUrl: './platform-exam-preview.component.html',
  styleUrls: ['./platform-exam-preview.component.scss']
})
export class PlatformExamPreviewComponent implements OnInit {

  idCourse = signal<number>(0);
  idExam = signal<number>(0);
  examModel = signal<ExamModel | undefined>(undefined);
  attempts = signal<ExamResultModel[] | undefined>(undefined);

  constructor(
    private activatedRoute: ActivatedRoute,
    private examService: ExamService,
    private examStateService: ExamStateService,
    private dialog: Dialog,
  ) { }

  ngOnInit(): void {
    this.activatedRoute.params.subscribe((params) => {
      this.idCourse.set(+params['idCourse'] || 0);
      this.loadExam();
    });
  }

  private loadExam() {
    if (!this.idCourse()) {
      return;
    }
    this.examService.getByIdCourse(this.idCourse()).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data.status <= 0 ? data : { status: 0, message: 'El curso no tiene examen' },
          });
          return;
        }
        this.examModel.set(data.object);
        this.idExam.set(data.object.idExam);
        this.examStateService.setExam(data.object);
        this.loadAttempts(data.object.idExam);
      },
      error: () => { },
    });
  }

  private loadAttempts(idExam: number) {
    this.examService.getAttempts(idExam).subscribe({
      next: (data) => {
        this.attempts.set(data.status > 0 ? data.list || [] : []);
      },
      error: () => { },
    });
  }

}
