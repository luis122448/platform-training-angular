import { AfterViewInit, Component, ElementRef, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommentModel } from '../../models/comment-class.model';
import { CommentService } from '@platform-service/comment.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { Dialog } from '@angular/cdk/dialog';
import { MyDate } from 'src/app/utils/date';

@Component({
  selector: 'app-item-comment-class',
  templateUrl: './item-comment-class.component.html',
  styleUrls: ['./item-comment-class.component.scss'],
})
export class ItemCommentClassComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() commentClass: CommentModel | undefined;
  @Input() idClass: number = 0;
  @Input() isOpenSidebar: boolean = false;

  isOpenDetail: boolean = false;
  isOpenReply: boolean = false;
  isOverflowing: boolean = false;

  // Collapsed height of a thread (Tailwind max-h-96)
  private readonly collapsedHeight = 384;
  private resizeObserver: ResizeObserver | undefined;
  @ViewChild('content') content: ElementRef<HTMLElement> | undefined;

  constructor(
    private commentService: CommentService,
    private dialog: Dialog,
    private ngZone: NgZone
  ) {
  }

  ngOnInit(): void {
    if (this.commentClass) {
      this.commentClass.specialDate = MyDate.converToCustomDateSpecial(this.commentClass.registerDate);
      (this.commentClass.commentModelList || []).forEach(reply => {
        reply.specialDate = MyDate.converToCustomDateSpecial(reply.registerDate);
      });
    }
  }

  ngAfterViewInit(): void {
    const element = this.content?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }
    // Markdown renders asynchronously, so watch the thread height instead of measuring once.
    // ResizeObserver is not patched by zone.js: re-enter the zone so the buttons it reveals
    // get their click listeners inside Angular.
    this.resizeObserver = new ResizeObserver(() => {
      const overflowing = element.scrollHeight > this.collapsedHeight + 4;
      if (overflowing !== this.isOverflowing) {
        this.ngZone.run(() => this.isOverflowing = overflowing);
      }
    });
    this.resizeObserver.observe(element);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  openReply() {
    this.isOpenReply = true;
  }

  registerComment($event: CommentModel | undefined) {
    if ($event && $event.idCommentRef == this.commentClass?.idComment) {
      $event.specialDate = MyDate.converToCustomDateSpecial($event.registerDate);
      this.commentClass?.commentModelList.push($event);
    }
    this.isOpenReply = false;
  }

  likeComment(idComment: number | undefined) {
    if (!idComment || !this.commentClass) {
      return;
    }
    const target = this.commentClass.idComment == idComment
      ? this.commentClass
      : this.commentClass.commentModelList.find((comment) => comment.idComment == idComment);
    if (!target) {
      return;
    }
    this.commentService.putVote(idComment, 1).subscribe({
      next: (data) => {
        if (data.status <= 0 || !data.object) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data,
          });
          return;
        }
        target.likeComment = data.object.likeComment ?? target.likeComment;
        target.dislikeComment = data.object.dislikeComment ?? target.dislikeComment;
        target.userVote = data.object.userVote ?? 0;
      },
      error: () => { },
    });
  }
}
