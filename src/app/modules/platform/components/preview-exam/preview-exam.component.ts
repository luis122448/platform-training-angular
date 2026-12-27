import { Dialog } from '@angular/cdk/dialog';
import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';
import { DialogQuestionComponent } from '@shared-component/dialog-question/dialog-question.component';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

@Component({
  selector: 'app-preview-exam',
  templateUrl: './preview-exam.component.html',
  styleUrls: ['./preview-exam.component.scss']
})
export class PreviewExamComponent {

  @Input() examModel : ExamModel | undefined = undefined;
  @Input() attempts: ExamResultModel[] | undefined = undefined;

  constructor(
    private router: Router,
    private dialog: Dialog
  ){ }

  get attemptsUsed(): number {
    return this.attempts?.length || 0;
  }

  get bestScore(): number {
    return Math.max(0, ...(this.attempts || []).map(a => a.score || 0));
  }

  get approvedAttempt(): ExamResultModel | undefined {
    return (this.attempts || []).filter(a => a.approved).sort((a, b) => a.attempt - b.attempt)[0];
  }

  onCertificate() {
    if (this.examModel?.idCourse) {
      this.router.navigate(['/platform/certificate', this.examModel.idCourse]);
    }
  }

  get noAttemptsLeft(): boolean {
    const max = this.examModel?.maxAttempts || 0;
    return max > 0 && this.attemptsUsed >= max;
  }

  onStartExam() {
    const exam = this.examModel;
    if (!exam?.idExam) {
      return;
    }
    if (this.approvedAttempt) {
      this.onCertificate();
      return;
    }
    if (this.noAttemptsLeft) {
      this.dialog.open(DialogErrorAlertComponent, {
        width: '400px',
        data: { status: -1, message: 'Has alcanzado el número máximo de intentos' },
      });
      return;
    }
    const left = (exam.maxAttempts || 0) - this.attemptsUsed;
    this.dialog.open<boolean>(DialogQuestionComponent, {
      width: '400px',
      data: {
        status: 0,
        message: `¿Deseas comenzar el examen? Tendrás ${exam.time} minutos y usarás 1 de tus ${left} intento(s) disponibles.`,
      },
    }).closed.subscribe(confirmed => {
      if (confirmed) {
        this.router.navigate(['/platform/exam', exam.idExam], { queryParams: { idCourse: exam.idCourse } });
      }
    });
  }

  onBackToCourse() {
    if (this.examModel?.idCourse) {
      this.router.navigate(['/platform/course', this.examModel.idCourse]);
    }
  }

  onViewResult() {
    if (this.examModel?.idExam) {
      this.router.navigate(['/platform/exam-result', this.examModel.idExam], { queryParams: { idCourse: this.examModel.idCourse } });
    }
  }

}
