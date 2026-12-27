import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';
import { ExamService } from '@platform-service/exam.service';
import { ExamStateService } from '@platform-service/exam-state.service';
import { LearningProgressService } from '@platform-service/learning-progress.service';

@Component({
  selector: 'app-platform-exam-result',
  templateUrl: './platform-exam-result.component.html',
  styleUrls: ['./platform-exam-result.component.scss']
})
export class PlatformExamResultComponent implements OnInit {

  idExam = signal<number>(0);
  idCourse = signal<number>(0);
  examModel = signal<ExamModel | undefined>(undefined);
  result = signal<ExamResultModel | undefined>(undefined);
  attempts = signal<ExamResultModel[]>([]);

  maxAttempts = computed(() => this.result()?.maxAttempts || this.examModel()?.maxAttempts || 0);
  attemptsUsed = computed(() => Math.max(this.attempts().length, this.result()?.attempt || 0));
  attemptsLeft = computed(() => Math.max(0, this.maxAttempts() - this.attemptsUsed()));
  // An approved exam is final (the backend refuses new attempts): offer the certificate instead
  approvedAttempt = computed((): ExamResultModel | undefined => [...this.attempts(), ...(this.result() ? [this.result()!] : [])]
    .filter(a => a.approved).sort((a, b) => a.attempt - b.attempt)[0]);
  isApproved = computed(() => !!this.approvedAttempt());

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private examService: ExamService,
    private examStateService: ExamStateService,
    private learningProgressService: LearningProgressService,
  ) { }

  ngOnInit(): void {
    this.idExam.set(+(this.activatedRoute.snapshot.paramMap.get('idExam') || 0));
    if (!this.idExam()) {
      return;
    }
    const exam = this.examStateService.getExam(this.idExam());
    this.examModel.set(exam);
    this.idCourse.set(exam?.idCourse || +(this.activatedRoute.snapshot.queryParamMap.get('idCourse') || 0));
    // Opened directly (no cached exam): title and course come from the course exam
    if (!exam && this.idCourse()) {
      this.learningProgressService.getExam(this.idCourse()).subscribe(e => {
        if (e && e.idExam === this.idExam()) {
          this.examModel.set(e);
          this.examStateService.setExam(e);
        }
      });
    }
    // Result just submitted (with per-question review), otherwise the latest attempt
    this.result.set(this.examStateService.getResult(this.idExam()));
    this.examService.getAttempts(this.idExam()).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          return;
        }
        const list = data.list || [];
        this.attempts.set(list);
        if (!this.result() && list.length) {
          this.result.set(list[0]);
        }
      },
      error: () => { },
    });
  }

  onBackToCourse() {
    if (this.idCourse()) {
      this.router.navigate(['/platform/course', this.idCourse()]);
    } else {
      this.router.navigate(['/platform/home']);
    }
  }

  onCertificate() {
    this.router.navigate(['/platform/certificate', this.idCourse()]);
  }

  onRetry() {
    this.router.navigate(['/platform/exam', this.idExam()], {
      queryParams: this.idCourse() ? { idCourse: this.idCourse() } : {},
    });
  }

}
