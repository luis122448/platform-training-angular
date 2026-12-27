import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Dialog } from '@angular/cdk/dialog';
import { DialogErrorAlertComponent } from '@shared-component/dialog-error-alert/dialog-error-alert.component';
import { MatsnackbarMessageComponent } from '@shared-component/matsnackbar-message/matsnackbar-message.component';
import { MatsnackbarSuccessComponent } from '@shared-component/matsnackbar-success/matsnackbar-success.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { MatSnackBarSuccessConfig } from 'src/app/utils/constants';
import { GlobalStatusService } from 'src/app/modules/platform/services/global-status.service';
import {
  faBuilding, faUser, faLock, faKey, faArrowRight, faArrowLeft, faRightToBracket, faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { faEye, faEyeSlash } from '@fortawesome/free-regular-svg-icons';
import { DefaultValuesService } from '@auth-service/default-values.service';
import { MetadataModel } from '@auth-model/metadata.model';

@Component({
  selector: 'app-login-form',
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.scss'],
})
export class LoginFormComponent {
  fromAuthLogin!: FormGroup;
  formVerifyCode!: FormGroup;
  faEye = faEye;
  faEyeSlash = faEyeSlash;
  faBuilding = faBuilding;
  faUser = faUser;
  faLock = faLock;
  faKey = faKey;
  faArrowRight = faArrowRight;
  faArrowLeft = faArrowLeft;
  faRightToBracket = faRightToBracket;
  faShieldHalved = faShieldHalved;
  readonly demoUser = 'TEST';
  readonly demoPassword = '1073741824';
  showPassword = false;
  LoginIn = true;
  // Verification code (6 boxes) and, in this demo, the code returned by the login call
  verificationCode: string[] = new Array(6);
  demoCode = '';

  private buildForm() {
    this.fromAuthLogin = this.formBuilder.group({
      company: ['0000000001', [Validators.required]],
      coduser: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });
  }

  private buildFormVerify() {
    this.formVerifyCode = this.formBuilder.group({
      company: [{ value: '0000000001', disabled: true }, [Validators.required]],
      coduser: [{ value: '', disabled: true }, [Validators.required]],
      verifyCode: [
        '',
        [Validators.required, Validators.minLength(6), Validators.maxLength(6)],
      ],
    });
  }

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private defaultValueService: DefaultValuesService,
    private globalStatusService: GlobalStatusService,
    private dialog: Dialog,
    private matSnackBar: MatSnackBar
  ) // Default-Values
  {
    this.buildForm();
    this.buildFormVerify();
  }

  // UI helper: fill the public demo credentials shown in the "Demo access" card
  fillDemoCredentials() {
    this.fromAuthLogin.patchValue({ coduser: this.demoUser, password: this.demoPassword });
    if (!this.company?.value) {
      this.company?.setValue('0000000001');
    }
  }

  // Demo: fill the 6 boxes with the code returned by the login call
  fillDemoCode() {
    this.verificationCode = this.demoCode.split('').slice(0, 6);
  }

  backToLogin() {
    this.LoginIn = true;
    this.demoCode = '';
    this.verificationCode = new Array(6);
    this.verifyCode?.reset('');
    this.matSnackBar.dismiss();
  }

  isInputInvalid(fieldName: string): boolean {
    const field = this.fromAuthLogin.get(fieldName);
    return field ? field.invalid && field.touched : true;
  }

  isInputInvalidVerify(fieldName: string): boolean {
    const field = this.formVerifyCode.get(fieldName);
    return field ? field.invalid && field.touched : true;
  }

  doLogin() {
    if (this.fromAuthLogin.invalid) {
      this.fromAuthLogin.markAllAsTouched();
      this.dialog.open(DialogErrorAlertComponent, {
        width: '400px',
        data: { no_required_fields: 'Y' },
      })
      return;
    }
    this.globalStatusService.setLoading(true);
    this.authService
      .postLogin(
        this.company?.value,
        this.coduser?.value,
        this.password?.value
      )
      .subscribe({
        next: (data) => {
          this.globalStatusService.setLoading(false);
          if (data.status < 0) {
            this.dialog.open(DialogErrorAlertComponent, {
              width: '400px',
              data: data,
            });
          } else if (data.object?.token) {
            this.onAuthenticated(data.metadata);
          } else if (data.object?.verifyCode) {
            // Two-step login: show the verification code step
            this.verifyCompany?.setValue(data.object.company || this.company?.value);
            this.verifyCoduser?.setValue(data.object.username || this.coduser?.value);
            this.verificationCode = new Array(6);
            this.demoCode = String(data.object.verifyCode);
            this.LoginIn = false;
            this.matSnackBar.openFromComponent(MatsnackbarMessageComponent, {
              data: `Verification code : ${data.object.verifyCode}`,
              duration: 75000,
              horizontalPosition: 'center',
              verticalPosition: 'top',
            });
          } else {
            this.dialog.open(DialogErrorAlertComponent, {
              width: '400px',
              data: { status: -1, message: data.message || 'Could not sign in' },
            });
          }
        },
        error: () => this.globalStatusService.setLoading(false),
      });
  }

  doVerifyCode() {
    this.verifyCode?.setValue(this.verificationCode.join(''));
    if (this.formVerifyCode.invalid) {
      this.formVerifyCode.markAllAsTouched();
      this.dialog.open(DialogErrorAlertComponent, {
        width: '400px',
        data: { no_required_fields: 'Y' },
      });
      return;
    }
    const { company, coduser, verifyCode } = this.formVerifyCode.getRawValue();
    this.globalStatusService.setLoading(true);
    this.authService
      .postVerifyCode(company, coduser, verifyCode)
      .subscribe({
        next: (data) => {
          this.globalStatusService.setLoading(false);
          if (data.status >= 0 && data.object?.token) {
            this.matSnackBar.dismiss();
            this.onAuthenticated(data.metadata);
          } else {
            this.dialog.open(DialogErrorAlertComponent, {
              width: '400px',
              data: { status: data.status < 0 ? data.status : -1, message: data.message || 'Invalid verification code' },
            });
          }
        },
        error: () => this.globalStatusService.setLoading(false),
      });
  }

  private onAuthenticated(metadata: MetadataModel | null) {
    this.defaultValueService.setLocalStorageValue('metadata', metadata);
    this.router.navigate(['/platform/home']);
    this.matSnackBar.openFromComponent(MatsnackbarSuccessComponent, {
      ...MatSnackBarSuccessConfig,
      data: 'Bienvenido a Platform Training',
    });
  }

  public onCodeInputChange(index: number, event: any): void {
    const value = event.target.value;

    // Si se ingresó un valor y no es el último campo de entrada, pasa automáticamente al siguiente campo
    if (value && index < this.verificationCode.length - 1) {
      // const nextInput = document.getElementById(`code-${index + 1}`) as HTMLInputElement;
      const nextInput = event.target.nextElementSibling as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  }

  public onBackspace(index: number, event: any){
    const value = event.target.value;
    if (!value && index > 0) {
      const previousInput = event.target.previousElementSibling as HTMLInputElement;
      if (previousInput) {
        previousInput.focus();
      }
    }
  }

  get company() {
    return this.fromAuthLogin.get('company');
  }
  get coduser() {
    return this.fromAuthLogin.get('coduser');
  }
  get password() {
    return this.fromAuthLogin.get('password');
  }
  get verifyCompany() {
    return this.formVerifyCode.get('company');
  }
  get verifyCoduser() {
    return this.formVerifyCode.get('coduser');
  }
  get verifyCode() {
    return this.formVerifyCode.get('verifyCode');
  }
}
