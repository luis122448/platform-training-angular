import { HttpContext, HttpContextToken } from '@angular/common/http';

// When false, TokenInterceptor leaves the request untouched (no token, no refresh)
export const CHECK_TOKEN = new HttpContextToken<boolean>(() => true);

// When true, ErrorInterceptor does not open its dialog (caller handles the error)
export const SKIP_ERROR_DIALOG = new HttpContextToken<boolean>(() => false);

export function checkToken() {
  return new HttpContext().set(CHECK_TOKEN, true)
}

export function uncheckToken() {
  return new HttpContext().set(CHECK_TOKEN, false)
}

// When true, LoaderInterceptor does not show the global spinner (background saves)
export const SKIP_LOADER = new HttpContextToken<boolean>(() => false);
