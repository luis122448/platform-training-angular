import { Dialog } from '@angular/cdk/dialog';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamModel, ExamQuestionModel } from '@platform-model/exam-model';
import { ExamService } from '@platform-service/exam.service';
import { ExamStateService } from '@platform-service/exam-state.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { DialogQuestionComponent } from '@shared-component/dialog-question/dialog-question.component';

interface ExamProgress {
  startAt: string;
  answers: Record<number, number>;
}

@Component({
  selector: 'app-platform-exam',
  templateUrl: './platform-exam.component.html',
  styleUrls: ['./platform-exam.component.scss']
})
export class PlatformExamComponent implements OnInit, OnDestroy {

  idExam = signal<number>(0);
  idCourse = signal<number>(0);
  examModel = signal<ExamModel | undefined>(undefined);
  questions = signal<ExamQuestionModel[]>([]);
  currentIndex = signal<number>(0);
  answers = signal<Record<number, number>>({});
  remainingSeconds = signal<number | null>(null);

  currentQuestion = computed(() => this.questions()[this.currentIndex()]);
  answeredCount = computed(() => this.questions().filter(q => this.answers()[q.idQuestion]).length);
  progressPercent = computed(() => this.questions().length ? Math.round(this.answeredCount() / this.questions().length * 100) : 0);
  remainingLabel = computed(() => {
    const total = this.remainingSeconds();
    if (total === null) {
      return '--:--';
    }
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });

  private startAt = new Date().toISOString();
  private timer: ReturnType<typeof setInterval> | undefined;
  private submitting = false;
  private blocked = false;

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private examService: ExamService,
    private examStateService: ExamStateService,
    private dialog: Dialog,
  ) { }

  ngOnInit(): void {
    this.idExam.set(+(this.activatedRoute.snapshot.paramMap.get('idExam') || 0));
    this.idCourse.set(+(this.activatedRoute.snapshot.queryParamMap.get('idCourse') || 0));
    if (!this.idExam()) {
      return;
    }
    // Check remaining attempts before starting (no timer, no questions if exhausted)
    this.examService.getAttempts(this.idExam()).subscribe({
      next: (data) => {
        const attempts = data.status > 0 ? data.list || [] : [];
        this.start(attempts.length, attempts[0]?.maxAttempts || 0, attempts.some(a => a.approved));
      },
      error: () => this.start(0, 0, false),
    });
  }

  private start(attemptsUsed: number, maxFromAttempts: number, approved: boolean) {
    this.resolveExam((exam) => {
      if (exam?.idCourse) {
        this.idCourse.set(exam.idCourse);
      }
      // An approved exam is final: go to the certificate
      if (approved) {
        this.blocked = true;
        this.dialog.open(DialogErrorAlertComponent, {
          width: '400px',
          data: { status: 1, message: 'Ya aprobaste este examen. Revisa tu certificado.' },
        }).closed.subscribe(() => this.router.navigate(['/platform/certificate', this.idCourse()]));
        return;
      }
      const maxAttempts = exam?.maxAttempts || maxFromAttempts;
      if (maxAttempts > 0 && attemptsUsed >= maxAttempts) {
        this.blocked = true;
        this.dialog.open(DialogErrorAlertComponent, {
          width: '400px',
          data: { status: -1, message: 'Has alcanzado el número máximo de intentos' },
        }).closed.subscribe(() => this.backToPreview(true));
        return;
      }
      this.restoreProgress();
      if (exam) {
        this.setExam(exam);
      }
      this.loadQuestions();
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private resolveExam(done: (exam: ExamModel | undefined) => void) {
    const cached = this.examStateService.getExam(this.idExam());
    if (cached || !this.idCourse()) {
      done(cached);
      return;
    }
    this.examService.getByIdCourse(this.idCourse()).subscribe({
      next: (data) => {
        if (data.status > 0 && data.object?.idExam === this.idExam()) {
          this.examStateService.setExam(data.object);
          done(data.object);
        } else {
          done(undefined);
        }
      },
      error: () => done(undefined),
    });
  }

  private setExam(exam: ExamModel) {
    this.examModel.set(exam);
    this.idCourse.set(exam.idCourse || this.idCourse());
    // A saved (abandoned) session whose time already ran out starts over
    const minutes = exam.time || 0;
    if (minutes > 0 && new Date(this.startAt).getTime() + minutes * 60000 <= Date.now()) {
      this.startAt = new Date().toISOString();
      this.answers.set({});
      this.saveProgress();
    }
    this.startTimer();
  }

  private loadQuestions() {
    this.examService.getQuestions(this.idExam()).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          this.dialog.open(DialogErrorAlertComponent, { width: '400px', data });
          return;
        }
        const list = [...(data.list || [])].sort((a, b) => (a.position || 0) - (b.position || 0));
        this.questions.set(list);
        if (this.currentIndex() >= list.length) {
          this.currentIndex.set(0);
        }
      },
      error: () => { },
    });
  }

  // Countdown from the exam time (minutes), measured from startAt so reloads keep the deadline
  private startTimer() {
    const minutes = this.examModel()?.time || 0;
    this.stopTimer();
    if (minutes <= 0) {
      return;
    }
    const deadline = new Date(this.startAt).getTime() + minutes * 60000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      this.remainingSeconds.set(left);
      if (left === 0) {
        this.stopTimer();
        this.submit(true);
      }
    };
    tick();
    this.timer = setInterval(tick, 1000);
  }

  private stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  isSelected(idQuestion: number, idAnswer: number): boolean {
    return this.answers()[idQuestion] === idAnswer;
  }

  isAnswered(idQuestion: number): boolean {
    return !!this.answers()[idQuestion];
  }

  selectAnswer(idQuestion: number, idAnswer: number) {
    this.answers.set({ ...this.answers(), [idQuestion]: idAnswer });
    this.saveProgress();
  }

  goTo(index: number) {
    if (index >= 0 && index < this.questions().length) {
      this.currentIndex.set(index);
    }
  }

  previous() {
    this.goTo(this.currentIndex() - 1);
  }

  next() {
    this.goTo(this.currentIndex() + 1);
  }

  confirmSubmit() {
    const pending = this.questions().length - this.answeredCount();
    const message = pending > 0
      ? `Tienes ${pending} pregunta(s) sin responder. ¿Deseas finalizar el examen?`
      : '¿Deseas finalizar y enviar el examen?';
    this.dialog.open<boolean>(DialogQuestionComponent, {
      width: '400px',
      data: { status: 0, message },
    }).closed.subscribe((confirmed) => {
      if (confirmed) {
        this.submit(false);
      }
    });
  }

  private submit(timeout: boolean) {
    if (this.submitting || this.blocked || !this.questions().length) {
      return;
    }
    this.submitting = true;
    this.stopTimer();
    const answers = this.questions()
      .filter(q => this.answers()[q.idQuestion])
      .map(q => ({ idQuestion: q.idQuestion, idAnswer: this.answers()[q.idQuestion] }));
    this.examService.postSubmit(this.idExam(), { startAt: this.startAt, answers }).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.submitting = false;
          this.clearProgress();
          this.dialog.open(DialogErrorAlertComponent, { width: '400px', data })
            .closed.subscribe(() => this.backToPreview());
          return;
        }
        this.clearProgress();
        this.examStateService.setResult(data.object);
        if (timeout) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: { status: 0, message: 'El tiempo del examen ha terminado, tus respuestas fueron enviadas' },
          });
        }
        this.router.navigate(['/platform/exam-result', this.idExam()], {
          queryParams: this.idCourse() ? { idCourse: this.idCourse() } : {},
        });
      },
      error: () => {
        // Allow retrying the submit (error dialog is shown by the interceptor)
        this.submitting = false;
      }
    });
  }

  private backToPreview(fallbackHome = false) {
    if (this.idCourse()) {
      this.router.navigate(['/platform/exam-preview', this.idCourse()]);
    } else if (fallbackHome) {
      this.router.navigate(['/platform/home']);
    }
  }

  private get progressKey() {
    return `exam-progress-${this.idExam()}`;
  }

  private restoreProgress() {
    try {
      const saved: ExamProgress | null = JSON.parse(sessionStorage.getItem(this.progressKey) || 'null');
      if (saved?.startAt) {
        this.startAt = saved.startAt;
        this.answers.set(saved.answers || {});
        return;
      }
    } catch { }
    this.saveProgress();
  }

  private saveProgress() {
    const progress: ExamProgress = { startAt: this.startAt, answers: this.answers() };
    sessionStorage.setItem(this.progressKey, JSON.stringify(progress));
  }

  private clearProgress() {
    sessionStorage.removeItem(this.progressKey);
  }

}
