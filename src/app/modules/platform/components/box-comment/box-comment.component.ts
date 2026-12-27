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

import { IconDefinition, faBold, faCode, faEye, faItalic, faLink, faListOl, faListUl, faPaperPlane, faPen, faQuoteLeft } from '@fortawesome/free-solid-svg-icons';

type ToolId = 'bold' | 'italic' | 'quote' | 'list-ol' | 'list-ul' | 'code' | 'link';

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
  isPreview: boolean = false;

  faEye = faEye;
  faPen = faPen;
  faPaperPlane = faPaperPlane;
  tools: { id: ToolId; title: string; icon: IconDefinition; separator?: boolean }[] = [
    { id: 'bold', title: 'Negrita', icon: faBold },
    { id: 'italic', title: 'Cursiva', icon: faItalic, separator: true },
    { id: 'quote', title: 'Cita', icon: faQuoteLeft },
    { id: 'list-ol', title: 'Lista numerada', icon: faListOl },
    { id: 'list-ul', title: 'Lista', icon: faListUl, separator: true },
    { id: 'code', title: 'Código', icon: faCode },
    { id: 'link', title: 'Enlace', icon: faLink },
  ];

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

  // Wraps the selection (or inserts a placeholder) with the markdown for the tool
  applyTool(id: ToolId, textarea: HTMLTextAreaElement) {
    const value: string = this.markdownContent?.value || '';
    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const wrap: Record<ToolId, (text: string) => string> = {
      'bold': t => `**${t || 'texto'}**`,
      'italic': t => `_${t || 'texto'}_`,
      'quote': t => `> ${t || 'cita'}`,
      'list-ol': t => `1. ${t || 'elemento'}`,
      'list-ul': t => `- ${t || 'elemento'}`,
      'code': t => '`' + (t || 'código') + '`',
      'link': t => `[${t || 'texto'}](https://)`,
    };
    const inserted = wrap[id](selected);
    this.markdownContent?.setValue(value.slice(0, start) + inserted + value.slice(end));
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + inserted.length, start + inserted.length);
    });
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
          this.matSnackBar.openFromComponent(MatsnackbarSuccessComponent, {
            ...MatSnackBarSuccessConfig,
            data: this.idCommentRef ? 'Respuesta publicada' : 'Comentario publicado',
          });
          this.markdownContent?.setValue('');
          this.isPreview = false;
          this.registerComment.emit({ ...commentRegister, idComment: data.object?.idComment || 0 });
        }
      },
      error: () => { },
    });
  }

  onLikeComment(idComment: number){
    this.updateVotes(idComment, 1);
  }

  onDislikeComment(idComment: number){
    this.updateVotes(idComment, -1);
  }

  private updateVotes(idComment: number, vote: 1 | -1) {
    if (!idComment) {
      return;
    }
    this.commentService.putVote(idComment, vote).subscribe({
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
