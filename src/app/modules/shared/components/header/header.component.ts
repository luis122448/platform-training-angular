import { Dialog } from '@angular/cdk/dialog';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@auth-service/auth.service';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { AvatarUser, UserAvatarComponent } from '@shared-component/user-avatar/user-avatar.component';
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { DialogDeleteQuestionComponent } from '@shared-component/dialog-delete-question/dialog-delete-question.component';

const DEMO_USERS = ['ADMIN', 'TEST'];

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {

  faRightFromBracket = faRightFromBracket;
  user: (AvatarUser & { role?: string }) | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private dialog: Dialog,
    defaultValuesService: DefaultValuesService
  ) {
    this.user = defaultValuesService.getLocalStorageValue('metadata')?.user || null;
  }

  get displayName(): string {
    return UserAvatarComponent.displayName(this.user);
  }

  // Same rule as Smart-Shell: the shared demo accounts get the "Demo profile" chip
  get isDemoProfile(): boolean {
    return DEMO_USERS.includes((this.user?.username ?? '').toUpperCase());
  }

  openDialogSesion(){
    const dialogCloseSesion = this.dialog.open(DialogDeleteQuestionComponent,{
      width: '400px',
      data: { status: 0, message: '¿Seguro que deseas cerrar sesión? Tendrás que volver a ingresar con tu usuario.' }
    })
    dialogCloseSesion.closed
    .subscribe(data =>{
      if (data) {
        this.authService.postLogout()
        this.router.navigate(['/auth/login'])
      }
    })
  }

}
