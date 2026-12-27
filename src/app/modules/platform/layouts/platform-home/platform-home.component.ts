import { Dialog } from '@angular/cdk/dialog';
import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { UserModuleModel } from '@platform-model/user-module.model';
import { UserClassModel } from '@platform-model/user-class.model';
import { LearningProgressService } from '@platform-service/learning-progress.service';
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
  started: boolean;
  classes: UserClassModel[];
}

interface ContinueItem {
  idClass: number;
  idCourse: number;
  title: string;
  courseTitle: string;
  urlImage: string;
  advance: number;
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

  overall = computed(() => LearningProgressService.summarize(this.courses().flatMap(c => c.classes)));
  continueItem = computed(() => this.findContinue(this.courses()));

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
    const perModule = modules.map(m => this.progressService.getModule(m.idModule).pipe(
      switchMap(detail => {
        const list = detail?.userCourseModelList || [];
        if (!list.length) {
          return of({ idModule: m.idModule, detail, courses: [] as CourseProgress[] });
        }
        return forkJoin(list.map(c => this.progressService.getClasses(c.idCourse).pipe(
          map(classes => ({ idModule: m.idModule, idCourse: c.idCourse, title: c.title, started: !!(c.begin || c.progress), classes }))
        ))).pipe(map(courses => ({ idModule: m.idModule, detail, courses })));
      })
    ));
    forkJoin(perModule).subscribe(results => {
      this.cards.update(cards => cards.map(card => {
        const result = results.find(r => r.idModule === card.module.idModule);
        const summary = LearningProgressService.summarize(result?.courses.flatMap(c => c.classes));
        return {
          ...card,
          advance: summary.advance,
          courses: result?.courses.length || 0,
          started: !!(result?.detail?.begin || result?.detail?.progress) || summary.advance > 0,
          loaded: true,
        };
      }));
      const courses = results.flatMap(r => r.courses);
      this.courses.set(courses);
      this.loadExams(courses);
    });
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

  // Class in progress first; otherwise the next unfinished class of a started course; otherwise the first class
  private findContinue(courses: CourseProgress[]): ContinueItem | null {
    const build = (course: CourseProgress, item: UserClassModel, resume: boolean): ContinueItem => ({
      idClass: item.idClass,
      idCourse: course.idCourse,
      title: item.title,
      courseTitle: course.title,
      urlImage: item.urlImage,
      advance: item.finalized ? 100 : Number(item.advance) || 0,
      resume,
    });
    for (const course of courses) {
      const item = course.classes.find(c => c.typeClass !== 'TAG' && !c.finalized && (c.progress || c.begin || c.advance > 0));
      if (item) {
        return build(course, item, true);
      }
    }
    for (const course of courses) {
      const videos = course.classes.filter(c => c.typeClass !== 'TAG');
      if (videos.some(c => c.finalized)) {
        const item = videos.find(c => !c.finalized);
        if (item) {
          return build(course, item, true);
        }
      }
    }
    for (const course of courses) {
      const item = course.classes.find(c => c.typeClass !== 'TAG' && !c.finalized);
      if (item) {
        return build(course, item, false);
      }
    }
    return null;
  }

}
