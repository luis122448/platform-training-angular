import { Component, DestroyRef, Input, OnChanges, OnInit, SimpleChanges, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommentModel } from '@platform-model/comment-class.model';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Dialog } from '@angular/cdk/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { ClassCommentService } from '@platform-service/class-comment.service';
import { GlobalStatusService } from '@platform-service/global-status.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { UserClassModel } from '@platform-model/user-class.model';
import { faComments } from '@fortawesome/free-solid-svg-icons';
import { MyDate } from 'src/app/utils/date';

type SortMode = 'votes' | 'recent' | 'unanswered';

@Component({
  selector: 'app-comment-class',
  templateUrl: './comment-class.component.html',
  styleUrls: ['./comment-class.component.scss']
})
export class CommentClassComponent implements OnInit, OnChanges{

  @Input() userClassModel : UserClassModel | undefined = undefined;
  listCommentClassModel = signal<CommentModel[]>([]);
  idClass = signal<number>(0);
  sortMode = signal<SortMode>('votes');
  faComments = faComments;
  sortOptions: { id: SortMode; label: string }[] = [
    { id: 'votes', label: 'Más votados' },
    { id: 'recent', label: 'Nuevos' },
    { id: 'unanswered', label: 'Sin responder' },
  ];

  totalComments = computed(() => this.listCommentClassModel()
    .reduce((acc, c) => acc + 1 + (c.commentModelList?.length || 0), 0));

  // Sorting/filtering is client side: the endpoint returns the whole thread list
  visibleComments = computed(() => {
    const list = [...this.listCommentClassModel()];
    const time = (c: CommentModel) => MyDate.convertToCustomDate(c.registerDate).getTime();
    switch (this.sortMode()) {
      case 'recent':
        return list.sort((a, b) => time(b) - time(a));
      case 'unanswered':
        return list.filter(c => !(c.commentModelList?.length));
      default:
        return list.sort((a, b) => (b.likeComment || 0) - (a.likeComment || 0));
    }
  });
  openSidebar: boolean = false;
  // On phones the comments sit below the class content, always expanded
  isStacked = false;
  private destroyRef = inject(DestroyRef);
  private breakpointObserver = inject(BreakpointObserver);
  openWriteComment: boolean = false;
  openSubComment: boolean = false;
  myCommentForm!: FormGroup

  private buildForm() {
    this.myCommentForm = this.formBuilder.group({
      type: [0,[Validators.required]],
      markdownContent: ['', [Validators.required]],
    });
  }

  constructor(
    private formBuilder: FormBuilder,
    private dialog: Dialog,
    private matSnackBar: MatSnackBar,
    private activatedRoute: ActivatedRoute,
    private classCommentService: ClassCommentService,
    ) {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Reload only when the class actually changes (progress saves replace the object)
    const idClass = this.userClassModel?.idClass || 0;
    if (changes['userClassModel'] && idClass !== this.idClass()) {
      this.idClass.set(idClass);
      this.searchComment();
    }
  }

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

  searchComment(){
    if (!this.idClass()) {
      this.listCommentClassModel.set([]);
      return;
    }
    this.classCommentService.getFindByClass(this.idClass()).subscribe({
      next: data =>{
        if(data.status<=0){
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data
          })
        }
        this.listCommentClassModel.set(data.list || []);
      },
      error: () => { },
    })

  }

  trackById(_: number, item: CommentModel) {
    return item.idComment;
  }

  onClickComment() {
    this.openWriteComment = !this.openWriteComment
  }

  onSendComment() {

  }

  registerComment($event: CommentModel | undefined) {
    if ($event && $event.idCommentRef === 0) {
      this.listCommentClassModel.set([...this.listCommentClassModel(), $event]);
    } else {
      this.listCommentClassModel.set(this.listCommentClassModel().map((comment) => {
        if (comment.idComment === $event?.idCommentRef) {
          comment.commentModelList.push($event as CommentModel);
        }
        return comment;
      }));
    }
  }

}
