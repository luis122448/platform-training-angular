import { Dialog } from '@angular/cdk/dialog';
import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { UserModuleModel } from '@platform-model/user-module.model';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';

interface ModuleCard {
  module: UserModuleModel;
  advance: number;
  courses: number;
  started: boolean;
  loaded: boolean;
}

interface CourseProgress {
  idModule: number;
  idCourse: number;
  title: string;
}

interface ContinueItem {
  idClass: number;
  idCourse: number;
  title: string;
  courseTitle: string;
  urlImage: string;
  advance: number;
  position: number;
  resume: boolean;
}

interface ExamSummary {
  idCourse: number;
  title: string;
  courseTitle: string;
  used: number;
  max: number;
  best: number;
  approved: boolean;
}

@Component({
  selector: 'app-platform-home',
  templateUrl: './platform-home.component.html',
  styleUrls: ['./platform-home.component.scss']
})
export class PlatformHomeComponent {

  user = signal<any>(null);
  cards = signal<ModuleCard[]>([]);
  courses = signal<CourseProgress[]>([]);
  exams = signal<ExamSummary[]>([]);
  loading = signal(true); // true until exams are loaded

  // Computed by the backend (GET /module/progress): overall = mean of every lesson, module = mean of its courses
  overall = signal<ProgressSummary>({ advance: 0, total: 0, finished: 0 });
  continueItem = signal<ContinueItem | null>(null);

  constructor(
    private defaultValuesService: DefaultValuesService,
    private progressService: LearningProgressService,
    private dialog: Dialog,
    private router: Router
  ) {
    const metadata = this.defaultValuesService.getLocalStorageValue('metadata');
    this.user.set(metadata?.user || null);
    const modules: UserModuleModel[] = Array.isArray(metadata?.modules) ? metadata.modules : [];
    if (modules.length === 0) {
      this.loading.set(false);
      this.dialog.open(DialogErrorAlertComponent, {
        width: '400px',
        data: { status: -1, message: 'El usuario no tiene módulos asignados!'},
      });
      return;
    }
    this.cards.set(modules.map(module => ({ module, advance: 0, courses: 0, started: false, loaded: false })));
    this.loadProgress(modules);
  }

  get firstName(): string {
    const user = this.user();
    return user?.name || user?.username || '';
  }

  statusLabel(card: ModuleCard): string {
    return LearningProgressService.statusLabel(card.advance, card.started);
  }

  openModule(idModule: number) {
    this.router.navigate(['/platform/module', idModule]);
  }

  openContinue() {
    const item = this.continueItem();
    if (item) {
      this.router.navigate(['/platform/class', item.idClass], { queryParams: { idCourse: item.idCourse } });
    }
  }

  openExam(idCourse: number) {
    this.router.navigate(['/platform/exam-preview', idCourse]);
  }

  private loadProgress(modules: UserModuleModel[]) {
    this.progressService.getSummary().subscribe(summary => {
      if (!summary) {
        this.cards.update(cards => cards.map(card => ({ ...card, loaded: true })));
        this.loading.set(false);
        return;
      }
      this.cards.update(cards => cards.map(card => {
        const m = summary.modules.find(x => x.idModule === card.module.idModule);
        return {
          ...card,
          advance: LearningProgressService.percent(m?.advance, !!m?.finalized),
          courses: m?.courses || 0,
          started: !!m?.begin,
          loaded: true,
        };
      }));
      this.overall.set({
        advance: LearningProgressService.percent(summary.advance, summary.totalClasses > 0 && summary.finishedClasses === summary.totalClasses),
        total: summary.totalClasses,
        finished: summary.finishedClasses,
      });
      const r = summary.resume;
      this.continueItem.set(r ? {
        idClass: r.idClass,
        idCourse: r.idCourse,
        title: r.title,
        courseTitle: r.courseTitle,
        urlImage: r.urlImage,
        advance: LearningProgressService.percent(r.progressPercent, Number(r.progressPercent) >= 100),
        position: Number(r.lastPositionSeconds) || 0,
        resume: !!r.resume,
      } : null);
      const courses = summary.modules
        .filter(m => modules.some(x => x.idModule === m.idModule))
        .flatMap(m => (m.courseList || []).map(c => ({ idModule: m.idModule, idCourse: c.idCourse, title: c.title })));
      this.courses.set(courses);
      this.loadExams(courses);
    });
  }

  formatTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  }

  private loadExams(courses: CourseProgress[]) {
    if (!courses.length) {
      this.loading.set(false);
      return;
    }
    forkJoin(courses.map(c => this.progressService.getExam(c.idCourse).pipe(
      switchMap(exam => !exam ? of(null) : this.progressService.getAttempts(exam.idExam).pipe(
        map(attempts => ({
          idCourse: c.idCourse,
          title: exam.title,
          courseTitle: exam.courseTitle || c.title,
          used: attempts.length,
          max: exam.maxAttempts,
          best: Math.max(0, ...attempts.map(a => a.score || 0)),
          approved: attempts.some(a => a.approved),
        } as ExamSummary))
      ))
    ))).subscribe(list => {
      this.exams.set(list.filter((e): e is ExamSummary => !!e));
      this.loading.set(false);
    });
  }

}
