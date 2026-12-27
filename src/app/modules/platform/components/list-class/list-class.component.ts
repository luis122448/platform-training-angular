import { AfterViewChecked, Component, DestroyRef, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserClassModel } from '@platform-model/user-class.model';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { UserCourseModel } from '@platform-model/user-course.model';
import { LearningProgressService, ProgressSummary } from '@platform-service/learning-progress.service';

// One row of the timeline: a class, or a section header (TAG) with its own completed/total count
export interface ClassListRow {
  item: UserClassModel;
  isSection: boolean;
  number: number;
  sectionDone: number;
  sectionTotal: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-list-class',
  templateUrl: './list-class.component.html',
  styleUrls: ['./list-class.component.scss']
})
export class ListClassComponent implements OnInit, OnChanges, AfterViewChecked {

  @Output() changeSpecificClass = new EventEmitter<number>();
  @Input() listUserClassModel: UserClassModel[] = [];
  @Input() userCourseModel: UserCourseModel | undefined = undefined;
  @Input() currentIdClass = 0;
  rows: ClassListRow[] = [];
  summary: ProgressSummary = { advance: 0, total: 0, finished: 0 };
  openSidebar = false;
  // On phones the class page stacks its columns, so the list is always shown expanded
  isStacked = false;
  private destroyRef = inject(DestroyRef);
  private scrolledTo = 0;

  faArrowLeft = faArrowLeft;

  constructor(
    private breakpointObserver: BreakpointObserver,
    private elementRef: ElementRef<HTMLElement>,
  ) { }

  ngOnInit(): void {
    this.breakpointObserver.observe('(max-width: 767.98px)')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(state => {
        this.isStacked = state.matches;
        this.openSidebar = state.matches;
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['listUserClassModel']) {
      this.buildRows();
    }
  }

  // Keep the current class visible inside the sidebar (desktop only: on phones it would move the page)
  ngAfterViewChecked(): void {
    if (this.isStacked || !this.currentIdClass || this.scrolledTo === this.currentIdClass) {
      return;
    }
    const el = this.elementRef.nativeElement.querySelector<HTMLElement>('[data-current="true"]');
    const box = this.elementRef.nativeElement.querySelector<HTMLElement>('.sidebar-left');
    if (el && box) {
      this.scrolledTo = this.currentIdClass;
      const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
      box.scrollTo({ top: Math.max(0, top) });
    }
  }

  setOpen(open: boolean) {
    this.openSidebar = this.isStacked || open;
  }

  onClickClass(idClass: number, typeClass: string){
    if (typeClass === 'CLASS' || typeClass === 'PROMO' || typeClass === 'FINAL'){
      this.changeSpecificClass.emit(idClass);
    }
  }

  trackRow(_: number, row: ClassListRow) {
    return row.item.idClass;
  }

  private buildRows() {
    const list = (this.listUserClassModel || []).filter(c => c.typeClass !== 'SEPARATOR');
    this.summary = LearningProgressService.summarize(list);
    const done = (c: UserClassModel) => !!(c.completed || c.finalized);
    let number = 0;
    this.rows = list.map((item, index) => {
      const isSection = item.typeClass === 'TAG';
      let sectionDone = 0;
      let sectionTotal = 0;
      if (isSection) {
        for (const next of list.slice(index + 1)) {
          if (next.typeClass === 'TAG') {
            break;
          }
          sectionTotal++;
          sectionDone += done(next) ? 1 : 0;
        }
      } else {
        number++;
      }
      return { item, isSection, number, sectionDone, sectionTotal, first: index === 0, last: index === list.length - 1 };
    });
  }

}
