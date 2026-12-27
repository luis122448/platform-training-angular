import { Component, Input, OnInit } from '@angular/core';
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
export class ItemCommentClassComponent implements OnInit{
  @Input() commentClass: CommentModel | undefined;
  @Input() idClass: number = 0;
  @Input() isOpenSidebar: boolean = false;

  isOpenDetail: boolean = false;
  isOpenReply: boolean = false;

  constructor(
    private commentService: CommentService,
    private dialog: Dialog
  ) {
  }

  ngOnInit(): void {
    if (this.commentClass) {
      this.commentClass.specialDate = MyDate.converToCustomDateSpecial(this.commentClass.registerDate);
    }
  }

  openReply() {
    this.isOpenReply = true;
  }

  registerComment($event: CommentModel | undefined) {
    if ($event && $event.idCommentRef == this.commentClass?.idComment) {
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
