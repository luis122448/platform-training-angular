import { Component, Inject } from '@angular/core';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Mensaje } from '../../models/mensaje.model';
import {
  faCheck,
  faChevronDown,
  faCircleInfo,
  faCircleXmark,
  faCopy,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';

export const MESSAGE_NODATAFOUND = 'No se encontraron resultados.';
export const MESSAGE_ONLY_ONE_CRITERION = 'Usa un solo criterio de búsqueda a la vez.';
export const MESSAGE_NO_FILE_SELECTED = 'Primero selecciona un archivo.';
export const MESSAGE_NO_REQUIRED_FIELDS = 'Completa los campos obligatorios (*) antes de continuar.';
export const MESSAGE_UNKNOWN_ERROR =
  'Ocurrió un problema al procesar tu solicitud. Inténtalo de nuevo; si continúa, contacta a soporte.';

// Same alert as Smart-Shell: tone by status (1/0 info, -1/-2 warning, others error);
// technical details (logMessage) only behind "Ver detalles"
@Component({
  selector: 'app-dialog-error-alert',
  templateUrl: './dialog-error-alert.component.html',
  styleUrls: ['./dialog-error-alert.component.scss']
})
export class DialogErrorAlertComponent {
  faChevronDown = faChevronDown;
  faCopy = faCopy;
  faCheck = faCheck;

  showDetails = false;
  copied = false;

  mensaje: Mensaje = { status: -3, message: MESSAGE_UNKNOWN_ERROR };

  constructor(
    private dialogRef: DialogRef,
    @Inject(DIALOG_DATA) private data: Mensaje
  ) {
    if (data.minimum_length) {
      this.mensaje = { status: -1, message: 'Ingresa al menos ' + data.minimum_length + ' caracteres.' };
    } else if (data.no_data_found) {
      this.mensaje = { status: -1, message: MESSAGE_NODATAFOUND };
    } else if (data.only_one_criterion) {
      this.mensaje = { status: -1, message: MESSAGE_ONLY_ONE_CRITERION };
    } else if (data.no_file_selected) {
      this.mensaje = { status: -1, message: MESSAGE_NO_FILE_SELECTED };
    } else if (data.no_required_fields) {
      this.mensaje = { status: -1, message: MESSAGE_NO_REQUIRED_FIELDS };
    } else if (typeof data.status === 'number' && data.message) {
      // Business-rule errors from the API (-2) are warnings the user can act on
      this.mensaje = { ...data, status: data.status === -2 ? -1 : data.status };
    } else {
      this.mensaje = { status: -3, message: MESSAGE_UNKNOWN_ERROR, logMessage: 'La respuesta de la API no trae status/message' };
    }
    // Only offer details when they add something to the message
    if (this.mensaje.logMessage && this.mensaje.logMessage.trim() === this.mensaje.message?.trim()) {
      this.mensaje = { ...this.mensaje, logMessage: undefined };
    }
  }

  get title(): string {
    switch (this.mensaje.status) {
      case 1:
      case 0:
        return 'Información';
      case -1:
        return 'Revisa lo siguiente';
      case -401:
        return 'Sesión expirada';
      case -403:
        return 'Acceso denegado';
      default:
        return 'Algo salió mal';
    }
  }

  get tone(): 'info' | 'warning' | 'error' {
    const status = this.mensaje.status;
    if (status === 1 || status === 0) return 'info';
    if (status === -1) return 'warning';
    return 'error';
  }

  get toneIcon() {
    return this.tone === 'info' ? faCircleInfo : this.tone === 'warning' ? faTriangleExclamation : faCircleXmark;
  }

  toggleDetails() {
    this.showDetails = !this.showDetails;
  }

  copyDetails() {
    const text = `${this.mensaje.message}\n${this.mensaje.logMessage ?? ''}`;
    navigator.clipboard?.writeText(text).then(() => {
      this.copied = true;
      setTimeout(() => (this.copied = false), 1500);
    });
  }

  onClose() {
    this.dialogRef.close();
  }
}
