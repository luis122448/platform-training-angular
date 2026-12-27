import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserClassService } from '@platform-service/user-class.service';
import { GlobalStatusService } from '@platform-service/global-status.service';
import { UserClassModel } from '@platform-model/user-class.model';
import { Dialog } from '@angular/cdk/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { UserCourseModel } from '@platform-model/user-course.model';
import { UserCourseService } from '@platform-service/user-course.service';

@Component({
  selector: 'app-list-class',
  templateUrl: './list-class.component.html',
  styleUrls: ['./list-class.component.scss']
})
export class ListClassComponent implements OnInit{

  @Output() changeSpecificClass = new EventEmitter<number>();
  @Input() listUserClassModel: UserClassModel[] = [];
  @Input() userCourseModel: UserCourseModel | undefined = undefined;
  idCourse = signal<number>(0);
  idClass = signal<number>(0);
  openSidebar = false;
  // On phones the class page stacks its columns, so the list is always shown expanded
  isStacked = false;
  private destroyRef = inject(DestroyRef);

  constructor(
    private breakpointObserver: BreakpointObserver,
  ) { }

  ngOnInit(): void {
    this.breakpointObserver.observe('(max-width: 767.98px)')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(state => {
        this.isStacked = state.matches;
        this.openSidebar = state.matches;
      });
  }

  setOpen(open: boolean) {
    this.openSidebar = this.isStacked || open;
  }

  onClickClass(idClass: number, typeClass: string){
    if (typeClass === 'CLASS' || typeClass === 'PROMO'){
      this.idClass.set(idClass);
      this.changeSpecificClass.emit(idClass);
    }
  }

}
