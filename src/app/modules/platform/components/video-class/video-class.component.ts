import { Component, ElementRef, EventEmitter, HostListener, Input, NgZone, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { ClassProgressRequest, UserClassModel } from '@platform-model/user-class.model';
import { UserClassService } from '@platform-service/user-class.service';
import { MediaService } from '@platform-service/media.service';
import { PLAYER_TAG, PlayerLoaderService } from '@platform-service/player-loader.service';
import { MatsnackbarSuccessComponent } from '@shared-component/matsnackbar-success/matsnackbar-success.component';
import { MatSnackBarSuccessConfig } from 'src/app/utils/constants';

// <platform-video-player> API (platform-training-react)
interface PlayerElement extends HTMLElement {
  play(): Promise<void>;
  pause(): void;
  seek(seconds: number): void;
  readonly currentTime: number;
  readonly duration: number;
  readonly watchedRanges?: [number, number][];
}

interface PlayerProgressDetail {
  videoId?: string;
  currentTime: number;
  duration: number;
  watchedRanges: [number, number][];
  watchedSeconds?: number;
}

// Resume only when there is something meaningful left to watch
const MIN_RESUME_SECONDS = 5;
const END_MARGIN_SECONDS = 10;

@Component({
  selector: 'app-video-class',
  templateUrl: './video-class.component.html',
  styleUrls: ['./video-class.component.scss']
})
export class VideoClassComponent implements OnChanges, OnDestroy {

  @Input() userClassModel: UserClassModel | undefined = undefined;
  @Input() nextClass: UserClassModel | undefined = undefined;
  @Output() progressChange = new EventEmitter<UserClassModel>();
  @Output() goNext = new EventEmitter<void>();

  @ViewChild('playerHost', { static: true }) playerHost!: ElementRef<HTMLDivElement>;

  unavailable = '';
  resumeAt = 0;
  showNext = false;

  private player: PlayerElement | null = null;
  private loadSeq = 0;
  private themeObserver: MutationObserver | undefined;
  // Last observation per class, flushed on class/route change
  private latest = new Map<number, ClassProgressRequest>();
  private lastSentKey = new Map<number, string>();
  // Classes already announced as completed (toast once, whichever arrives first: player event or backend)
  private completedIds = new Set<number>();
  private inFlight = false;
  // Page is unloading: every save must use fetch keepalive
  private unloading = false;
  // Newest unsent observation per class (a class change must not drop the previous class's last save)
  private pending = new Map<number, ClassProgressRequest>();

  constructor(
    private userClassService: UserClassService,
    private mediaService: MediaService,
    private playerLoader: PlayerLoaderService,
    private matSnackBar: MatSnackBar,
    private zone: NgZone,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['userClassModel'];
    if (!change) {
      return;
    }
    const previous: UserClassModel | undefined = change.previousValue;
    const current = this.userClassModel;
    if (previous?.idClass === current?.idClass) {
      return;
    }
    if (previous) {
      this.captureLive(previous.idClass);
      this.flush(previous.idClass);
    }
    this.mountPlayer(current);
  }

  ngOnDestroy(): void {
    this.loadSeq++;
    if (this.userClassModel) {
      this.captureLive(this.userClassModel.idClass);
      this.flush(this.userClassModel.idClass);
    }
    this.removePlayer();
    this.themeObserver?.disconnect();
  }

  // Full page exit (reload, close, external link): the player's own flush may come while the page still
  // reports "visible", so read its live state here and send it with fetch keepalive
  @HostListener('window:pagehide')
  @HostListener('window:beforeunload')
  onPageHide() {
    this.unloading = true;
    const id = this.userClassModel?.idClass;
    if (!id) {
      return;
    }
    this.captureLive(id);
    const body = this.latest.get(id);
    if (body && this.lastSentKey.get(id) !== this.keyOf(body)) {
      this.lastSentKey.set(id, this.keyOf(body));
      this.userClassService.sendProgressOnUnload(body);
    }
  }

  // Current player state for the class it is showing (nothing when it has not played)
  private captureLive(idClass: number) {
    const el = this.player;
    if (!el || el.getAttribute('video-id') !== String(idClass)) {
      return;
    }
    const ranges = Array.isArray(el.watchedRanges) ? el.watchedRanges : null;
    const currentTime = Number(el.currentTime) || 0;
    if (!ranges || (!ranges.length && currentTime <= 0)) {
      return;
    }
    this.latest.set(idClass, { idClass, currentTime, duration: Number(el.duration) || 0, watchedRanges: ranges });
  }

  watchAgain() {
    this.showNext = false;
    this.player?.seek(0);
    this.player?.play();
  }

  openNext() {
    this.showNext = false;
    this.goNext.emit();
  }

  formatTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  }

  // ------------------------------------------------------------------ player lifecycle

  private async mountPlayer(model: UserClassModel | undefined) {
    const seq = ++this.loadSeq;
    this.removePlayer();
    this.unavailable = '';
    this.showNext = false;
    if (!model) {
      return;
    }
    const completed = !!(model.completed || model.finalized);
    if (completed) {
      this.completedIds.add(model.idClass);
    }
    const position = Number(model.lastPositionSeconds ?? model.requiredTime) || 0;
    const duration = Number(model.duration) || 0;
    this.resumeAt = !completed && position >= MIN_RESUME_SECONDS && (!duration || position < duration - END_MARGIN_SECONDS)
      ? Math.floor(position) : 0;

    const attrs: Record<string, string> = {
      'video-id': String(model.idClass),
      'title': model.title || '',
      'start-at': String(this.resumeAt),
      'watched-ranges': JSON.stringify(model.watchedRanges || []),
      'theme': this.currentTheme(),
    };
    if (model.videoSource === 'HOSTED') {
      const video = model.idMediaVideo ? await firstValueFrom(this.mediaService.getVideo(model.idMediaVideo)) : null;
      if (seq !== this.loadSeq) {
        return;
      }
      if (!video?.hlsUrl) {
        this.unavailable = 'El video de esta clase no está disponible por el momento.';
        return;
      }
      attrs['source'] = 'hls';
      attrs['src'] = video.hlsUrl;
      if (video.thumbnailUrl) {
        attrs['poster'] = video.thumbnailUrl;
      }
    } else if (model.idVideo) {
      attrs['source'] = 'youtube';
      attrs['youtube-id'] = model.idVideo;
      if (model.urlImage) {
        attrs['poster'] = model.urlImage;
      }
    } else {
      this.unavailable = 'Esta clase aún no tiene video.';
      return;
    }

    try {
      await this.playerLoader.load();
    } catch {
      if (seq === this.loadSeq) {
        this.unavailable = 'No se pudo cargar el reproductor. Recarga la página para intentarlo de nuevo.';
      }
      return;
    }
    if (seq !== this.loadSeq) {
      return;
    }
    const element = document.createElement(PLAYER_TAG) as PlayerElement;
    element.className = 'video-player';
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value));
    // Listeners stay attached for the element's lifetime: its final flush (disconnect) still reaches us
    element.addEventListener('player-progress', (e) => this.zone.run(() => this.onProgress(e as CustomEvent<PlayerProgressDetail>)));
    element.addEventListener('player-completed', (e) => this.zone.run(() => this.onCompleted(e as CustomEvent)));
    element.addEventListener('player-ended', () => this.zone.run(() => this.onEnded()));
    element.addEventListener('player-error', (e) => console.warn('[player]', (e as CustomEvent).detail));
    this.playerHost.nativeElement.appendChild(element);
    this.player = element;
    this.observeTheme();
  }

  private removePlayer() {
    if (this.player) {
      this.player.remove();
      this.player = null;
    }
  }

  // ------------------------------------------------------------------ progress

  private onProgress(event: CustomEvent<PlayerProgressDetail>) {
    const d = event.detail;
    const idClass = Number(d?.videoId) || this.userClassModel?.idClass;
    if (!idClass || !d) {
      return;
    }
    const body: ClassProgressRequest = {
      idClass,
      currentTime: Number(d.currentTime) || 0,
      duration: Number(d.duration) || 0,
      watchedRanges: Array.isArray(d.watchedRanges) ? d.watchedRanges : [],
    };
    this.latest.set(idClass, body);
    if (this.unloading || document.visibilityState === 'hidden') {
      this.userClassService.sendProgressOnUnload(body);
      this.lastSentKey.set(idClass, this.keyOf(body));
      return;
    }
    this.send(body);
  }

  private onCompleted(event: CustomEvent) {
    const model = this.userClassModel;
    const idClass = Number(event.detail?.videoId) || model?.idClass;
    if (!model || model.idClass !== idClass) {
      return;
    }
    if (!(model.completed || model.finalized)) {
      // Instant feedback; the backend confirms with the next save (>= 90 % of the merged ranges)
      this.progressChange.emit({ ...model, completed: true, finalized: true, progressPercent: 100, advance: 100 });
    }
    this.announceCompleted(model.idClass);
    this.flush(model.idClass, true);
  }

  private onEnded() {
    if (this.nextClass) {
      this.showNext = true;
    }
  }

  private flush(idClass: number, force = false) {
    const body = this.latest.get(idClass);
    if (body) {
      this.send(body, force);
    }
  }

  // Dedupe identical observations and keep a single request in flight (the newest one waits)
  private send(body: ClassProgressRequest, force = false) {
    const key = this.keyOf(body);
    if (!force && this.lastSentKey.get(body.idClass) === key) {
      return;
    }
    if (this.inFlight) {
      this.pending.set(body.idClass, body);
      return;
    }
    this.inFlight = true;
    this.lastSentKey.set(body.idClass, key);
    this.userClassService.postProgress(body).subscribe({
      next: (r) => {
        if (r?.status > 0 && r.object) {
          this.applyServer(r.object);
        }
      },
      error: () => this.lastSentKey.delete(body.idClass),
    }).add(() => {
      this.inFlight = false;
      const next = this.pending.values().next().value as ClassProgressRequest | undefined;
      if (next) {
        this.pending.delete(next.idClass);
        this.send(next);
      }
    });
  }

  private announceCompleted(idClass: number) {
    if (this.completedIds.has(idClass)) {
      return;
    }
    this.completedIds.add(idClass);
    this.matSnackBar.openFromComponent(MatsnackbarSuccessComponent, {
      ...MatSnackBarSuccessConfig,
      duration: 2500,
      data: 'Clase completada',
    });
  }

  private applyServer(saved: UserClassModel) {
    if (saved.completed && saved.idClass === this.userClassModel?.idClass) {
      this.announceCompleted(saved.idClass);
    }
    const base = this.userClassModel?.idClass === saved.idClass ? this.userClassModel : undefined;
    this.progressChange.emit({
      ...(base || ({} as UserClassModel)),
      idClass: saved.idClass,
      begin: saved.begin,
      progress: saved.progress,
      finalized: saved.finalized,
      advance: saved.advance,
      requiredTime: saved.requiredTime,
      lastPositionSeconds: saved.lastPositionSeconds,
      watchedRanges: saved.watchedRanges,
      watchedSeconds: saved.watchedSeconds,
      progressPercent: saved.progressPercent,
      completed: saved.completed,
      completedAt: saved.completedAt,
      lastWatchedAt: saved.lastWatchedAt,
    });
  }

  private keyOf(body: ClassProgressRequest): string {
    const watched = body.watchedRanges.reduce((acc, r) => acc + Math.max(0, (r?.[1] || 0) - (r?.[0] || 0)), 0);
    return `${Math.round(body.currentTime)}|${Math.round(watched)}`;
  }

  // ------------------------------------------------------------------ theme

  // The controls sit on top of the video, so they stay dark in both page themes (as on YouTube):
  // the light player theme turned the control bar and its gradient into a white haze over the image
  private currentTheme(): 'dark' | 'light' {
    return 'dark';
  }

  private observeTheme() {
    if (this.themeObserver) {
      return;
    }
    this.themeObserver = new MutationObserver(() => this.player?.setAttribute('theme', this.currentTheme()));
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

}
