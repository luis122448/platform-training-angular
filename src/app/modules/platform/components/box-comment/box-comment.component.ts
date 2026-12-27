import { Dialog } from '@angular/cdk/dialog';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserMetadataModel } from '@auth-model/metadata.model';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { CommentModel } from '@platform-model/comment-class.model';
import { CommentService } from '@platform-service/comment.service';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { MatsnackbarSuccessComponent } from '@shared-component/matsnackbar-success/matsnackbar-success.component';
import { MatSnackBarSuccessConfig, NoDataFoundMessageDialog } from 'src/app/utils/constants';

@Component({
  selector: 'app-box-comment',
  templateUrl: './box-comment.component.html',
  styleUrls: ['./box-comment.component.scss'],
})
export class BoxCommentComponent implements OnInit, OnChanges {
  @Input() isOpenSidebar: boolean = false;
  @Input() idClass: number = 0;
  @Input() idCommentRef: number = 0;
  @Output() registerComment = new EventEmitter<CommentModel | undefined>();

  myCommentForm!: FormGroup;
  basicUser: UserMetadataModel | undefined;
  isShowHelp: boolean = true;

  private buildForm() {
    const type = this.idCommentRef != 0 ? 'RESPONSE' : 'QUEST';
    this.myCommentForm = this.formBuilder.group({
      idCommentRef: [this.idCommentRef],
      typeComment: [type, [Validators.required]],
      markdownContent: ['', [Validators.required]],
    });
  }

  constructor(
    private formBuilder: FormBuilder,
    private defaultValuesServices: DefaultValuesService,
    private commentService: CommentService,
    private dialog: Dialog,
    private matSnackBar: MatSnackBar
  ) {
    this.buildForm();
    this.basicUser = this.defaultValuesServices.getLocalStorageValue('metadata')?.user;
  }

  // Inputs are not available in the constructor: sync the form once they arrive
  ngOnInit(): void {
    this.syncCommentType();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['idCommentRef'] && this.myCommentForm) {
      this.syncCommentType();
    }
  }

  private syncCommentType() {
    const isReply = !!this.idCommentRef;
    this.myCommentForm.patchValue({
      idCommentRef: this.idCommentRef || 0,
      typeComment: isReply ? 'RESPONSE' : (this.typeComment?.value === 'RESPONSE' ? 'QUEST' : this.typeComment?.value || 'QUEST'),
    });
  }

  onClickComment() {
    this.isShowHelp = false;
  }

  onSendComment() {
    if (this.myCommentForm.invalid) {
      return;
    }
    const commentRegister: CommentModel = {
      idCommentRef: this.idCommentRef || 0,
      idComment: 0,
      idClass: this.idClass,
      typeComment: this.typeComment?.value,
      registerUser: 0,
      username: this.basicUser?.username || '',
      urlPhoto: this.basicUser?.urlPhoto || '',
      registerDate: new Date(),
      likeComment: 0,
      dislikeComment: 0,
      markdownContent: this.markdownContent?.value,
      commentModelList: [],
    };
    this.commentService.postSave(this.idCommentRef, commentRegister).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data,
          });
        } else {
          this.matSnackBar.openFromComponent(
            MatsnackbarSuccessComponent,
            MatSnackBarSuccessConfig
          );
          this.markdownContent?.setValue('');
          this.isShowHelp = true;
          this.registerComment.emit({ ...commentRegister, idComment: data.object?.idComment || 0 });
        }
      },
      error: () => { },
    });
  }

  onLikeComment(idComment: number){
    this.updateVotes(idComment, 1, 0);
  }

  onDislikeComment(idComment: number){
    this.updateVotes(idComment, 0, 1);
  }

  private updateVotes(idComment: number, like: number, dislike: number) {
    if (!idComment) {
      return;
    }
    this.commentService.putUpdate(idComment, like, dislike).subscribe({
      next: (data) => {
        if (data.status <= 0) {
          this.dialog.open(DialogErrorAlertComponent, {
            width: '400px',
            data: data,
          });
        }
      },
      error: () => { },
    });
  }

  get markdownContent() {
    return this.myCommentForm.get('markdownContent');
  }

  get typeComment() {
    return this.myCommentForm.get('typeComment');
  }

}
