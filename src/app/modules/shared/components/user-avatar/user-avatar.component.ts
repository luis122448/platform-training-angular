import { Component, Input, OnChanges } from '@angular/core';

export interface AvatarUser {
  username?: string;
  name?: string;
  lastName?: string;
  urlPhoto?: string;
}

const AVATAR_SIZES: Record<'sm' | 'md' | 'lg' | 'xl', { box: string; text: string; dot: string }> = {
  sm: { box: 'h-8 w-8', text: 'text-xs', dot: 'h-2.5 w-2.5' },
  md: { box: 'h-9 w-9', text: 'text-xs', dot: 'h-2.5 w-2.5' },
  lg: { box: 'h-11 w-11', text: 'text-sm', dot: 'h-3 w-3' },
  xl: { box: 'h-14 w-14', text: 'text-lg', dot: 'h-3.5 w-3.5' },
};

// Same avatar as Smart-Shell's user card: the photo when one really loads,
// otherwise the initials on a blue gradient; optional green online dot
@Component({
  selector: 'app-user-avatar',
  templateUrl: './user-avatar.component.html',
})
export class UserAvatarComponent implements OnChanges {
  @Input() user: AvatarUser | null | undefined;
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  @Input() online = false;

  photoFailed = false;

  ngOnChanges(): void {
    this.photoFailed = false;
  }

  get sizes() {
    return AVATAR_SIZES[this.size];
  }

  get displayName(): string {
    return UserAvatarComponent.displayName(this.user);
  }

  // The seeded generic silhouette is a placeholder, not a real photo
  get hasPhoto(): boolean {
    const url = this.user?.urlPhoto || '';
    return !!url && !url.includes('avatar-default') && !this.photoFailed;
  }

  get initials(): string {
    const words = this.displayName.split(/\s+/).filter(w => w.length > 0);
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return words.slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  }

  static displayName(user: AvatarUser | null | undefined): string {
    const name = [user?.name, user?.lastName].map(p => (p ?? '').trim()).filter(p => p).join(' ');
    return name || user?.username || 'Guest';
  }
}
