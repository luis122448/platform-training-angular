import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { CompanyProfileModel } from '@platform-model/company-profile.model';
import { ExamModel, ExamResultModel } from '@platform-model/exam-model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { CompanyService } from '@platform-service/company.service';
import { LearningProgressService } from '@platform-service/learning-progress.service';
import { UserCourseService } from '@platform-service/user-course.service';
import { UserAvatarComponent } from '@shared-component/user-avatar/user-avatar.component';
import { faArrowLeft, faAward, faDownload } from '@fortawesome/free-solid-svg-icons';

// Course certificate: issued once the user has an approved attempt of the course exam
@Component({
  selector: 'app-platform-certificate',
  templateUrl: './platform-certificate.component.html',
  styleUrls: ['./platform-certificate.component.scss']
})
export class PlatformCertificateComponent implements OnInit {

  faDownload = faDownload;
  faArrowLeft = faArrowLeft;
  faAward = faAward;

  loading = signal(true);
  idCourse = signal(0);
  course = signal<UserCourseModel | null>(null);
  exam = signal<ExamModel | null>(null);
  approved = signal<ExamResultModel | null>(null);
  company = signal<CompanyProfileModel | null>(null);
  user: any = null;

  studentName = computed(() => UserAvatarComponent.displayName(this.user));
  teacherName = computed(() => {
    const t: any = this.course()?.teacherModel;
    return [t?.name, t?.lastName].filter((x: string) => !!x).join(' ');
  });
  classCount = computed(() => (this.course()?.userClassModelList || [])
    .filter(c => c.typeClass !== 'TAG' && c.typeClass !== 'SEPARATOR').length);
  // Total video time of the course, shown as "X h Y min"
  durationLabel = computed(() => {
    const seconds = (this.course()?.userClassModelList || []).reduce((s, c) => s + (Number(c.duration) || 0), 0);
    const minutes = Math.max(1, Math.round(seconds / 60));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h} h ${m} min` : `${m} min`;
  });
  issuedAt = computed(() => LearningProgressService.time(this.approved()?.finishAt as any) || Date.now());
  issuedLabel = computed(() => {
    const d = new Date(this.issuedAt());
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
  });
  // Readable and stable for the same user, course and approval date
  code = computed(() => {
    const d = new Date(this.issuedAt());
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const user = String(this.user?.idUser ?? 0).padStart(4, '0');
    return `PT-${String(this.idCourse()).padStart(3, '0')}-${user}-${ymd}`;
  });

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private userCourseService: UserCourseService,
    private learningProgressService: LearningProgressService,
    private companyService: CompanyService,
    defaultValuesService: DefaultValuesService,
  ) {
    this.user = defaultValuesService.getLocalStorageValue('metadata')?.user || null;
  }

  ngOnInit(): void {
    const idCourse = +(this.activatedRoute.snapshot.paramMap.get('idCourse') || 0);
    this.idCourse.set(idCourse);
    if (!idCourse) {
      this.loading.set(false);
      return;
    }
    this.companyService.getProfile().subscribe(p => this.company.set(p));
    this.userCourseService.getFindByCourse(idCourse).subscribe({
      next: (data) => this.course.set(data.status > 0 ? data.object : null),
      error: () => { },
    });
    this.learningProgressService.getExam(idCourse).pipe(
      switchMap(exam => forkJoin({ exam: of(exam), attempts: exam ? this.learningProgressService.getAttempts(exam.idExam) : of([]) }))
    ).subscribe(({ exam, attempts }) => {
      this.exam.set(exam);
      // The first approved attempt is the date of the certificate
      const ok = attempts.filter(a => a.approved).sort((a, b) => a.attempt - b.attempt)[0];
      this.approved.set(ok || null);
      this.loading.set(false);
    });
  }

  download() {
    window.print();
  }

  onBack() {
    this.router.navigate(['/platform/course', this.idCourse()]);
  }

  onExam() {
    this.router.navigate(['/platform/exam-preview', this.idCourse()]);
  }
}
