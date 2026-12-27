import { Component, Inject } from '@angular/core';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { faCircleQuestion, faRightFromBracket, faTrash, faTrashArrowUp } from '@fortawesome/free-solid-svg-icons';
import { Mensaje } from '../../models/mensaje.model';

@Component({
  selector: 'app-dialog-delete-question',
  templateUrl: './dialog-delete-question.component.html',
  styleUrls: ['./dialog-delete-question.component.scss']
})
export class DialogDeleteQuestionComponent {

  faTrashArrowUp = faTrashArrowUp
  faTrash = faTrash
  faCircleQuestion = faCircleQuestion
  faRightFromBracket = faRightFromBracket
  mensaje: Mensaje = {
    status: -3,
    message: 'Ocurrió un problema al procesar tu solicitud. Inténtalo de nuevo.'
  }

  constructor(
    private dialogRef: DialogRef,
    @Inject(DIALOG_DATA) private data: Mensaje
  ){
    this.mensaje = data
  }

  /**
   * Reused for deletions, reactivations and other confirmations (e.g. sign off), as in Smart-Shell.
   * Callers' status codes are not consistent, so the kind is taken from the message.
   */
  get kind(): 'delete' | 'reactivate' | 'signoff' | 'confirm' {
    const message = (this.mensaje?.message ?? '').toLowerCase();
    if (/^\s*¿?\s*(deseas |desea )?(reactivar|restaurar)/.test(message)) return 'reactivate';
    if (/^\s*¿?\s*(deseas |desea )?(eliminar|borrar)/.test(message)) return 'delete';
    if (message.includes('cerrar sesión') || message.includes('cerrar sesion')) return 'signoff';
    return 'confirm';
  }

  get isDestructive(): boolean {
    return this.kind === 'delete' || this.kind === 'reactivate';
  }

  closeDialog(data: boolean){
    this.dialogRef.close(data)
  }
}
