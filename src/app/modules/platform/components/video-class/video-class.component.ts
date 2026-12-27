import { Component, OnDestroy, ViewChild, ElementRef, Input, Output, EventEmitter, ChangeDetectorRef, OnChanges, SimpleChanges, AfterViewInit, HostListener } from '@angular/core';
import { YouTubePlayer } from '@angular/youtube-player';
import { UserClassModel, UserClassProgressModel } from '../../models/user-class.model';
import { UserClassService } from '@platform-service/user-class.service';

// YouTube player states
const YT_ENDED = 0;
const YT_PLAYING = 1;
const YT_PAUSED = 2;
const SAVE_INTERVAL_MS = 15000;

@Component({
  selector: 'app-video-class',
  templateUrl: './video-class.component.html',
  styleUrls: ['./video-class.component.scss']
})
export class VideoClassComponent implements OnChanges, AfterViewInit, OnDestroy{

  @Input() userClassModel: UserClassModel | undefined = undefined;
  @Output() progressChange = new EventEmitter<UserClassModel>();

  @ViewChild('videoContainer') demoYouTubePlayer: ElementRef<HTMLDivElement> | undefined;
  @ViewChild(YouTubePlayer) player: YouTubePlayer | undefined;
  videoWidth: number | undefined;
  videoHeight: number | undefined;
  startSeconds = 0;

  private saveTimer: ReturnType<typeof setInterval> | undefined;
  private dirty = false;

  constructor(
    private userClassService: UserClassService,
    private changeDetectorRef: ChangeDetectorRef,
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
      this.captureTime(previous);
      this.save(previous);
    }
    this.stopTimer();
    // Resume where the user left off unless the class is already completed.
    // Only set on class change: the player re-cues whenever startSeconds changes.
    this.startSeconds = current && !current.finalized ? Math.floor(Number(current.requiredTime) || 0) : 0;
  }

  ngAfterViewInit(): void {
    this.onResize();
    window.addEventListener('resize', this.onResize);
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResize);
    this.stopTimer();
    if (this.userClassModel) {
      this.captureTime(this.userClassModel);
      this.save(this.userClassModel);
    }
  }

  @HostListener('window:beforeunload')
  onBeforeUnload() {
    if (this.userClassModel) {
      this.captureTime(this.userClassModel);
      this.save(this.userClassModel);
    }
  }

  onResize = (): void => {
    // 16:9 player filling its column; the column width is capped in CSS (.class-content)
    // so the player never takes the whole height and the details stay visible below
    const element = this.demoYouTubePlayer?.nativeElement;
    if (element) {
      this.videoWidth = Math.min(element.clientWidth, 1280);
      this.videoHeight = Math.round(this.videoWidth * 9 / 16);
      this.changeDetectorRef.detectChanges();
    }
  }

  onStateChange(event: any){
    const model = this.userClassModel;
    if (!model) {
      return;
    }
    switch (event?.data) {
      case YT_PLAYING:
        if (!model.begin || !model.progress) {
          model.begin = true;
          model.progress = true;
          this.dirty = true;
          this.save(model);
        }
        this.startTimer();
        break;
      case YT_PAUSED:
        this.stopTimer();
        this.captureTime(model);
        this.save(model);
        break;
      case YT_ENDED:
        this.stopTimer();
        model.begin = true;
        model.progress = true;
        model.finalized = true;
        model.advance = 100;
        model.requiredTime = 0;
        this.dirty = true;
        this.save(model);
        break;
    }
  }

  onReady(event: any){ }

  private startTimer() {
    if (this.saveTimer) {
      return;
    }
    this.saveTimer = setInterval(() => {
      if (this.userClassModel) {
        this.captureTime(this.userClassModel);
        this.save(this.userClassModel);
      }
    }, SAVE_INTERVAL_MS);
  }

  private stopTimer() {
    if (this.saveTimer) {
      clearInterval(this.saveTimer);
      this.saveTimer = undefined;
    }
  }

  // Reads the player position into the model (only for the class currently loaded)
  private captureTime(model: UserClassModel) {
    if (!this.player || model.finalized || model.idVideo !== this.player.videoId) {
      return;
    }
    const current = this.player.getCurrentTime() || 0;
    const duration = this.player.getDuration() || 0;
    if (current <= 0) {
      return;
    }
    const advance = duration > 0 ? Math.min(100, Math.round((current / duration) * 100)) : 0;
    if (Math.abs((Number(model.requiredTime) || 0) - current) >= 1) {
      model.requiredTime = Math.floor(current);
      this.dirty = true;
    }
    if (advance > (Number(model.advance) || 0)) {
      model.advance = advance;
      this.dirty = true;
    }
  }

  private save(model: UserClassModel) {
    if (!this.dirty) {
      return;
    }
    this.dirty = false;
    const body: UserClassProgressModel = {
      idClass: model.idClass,
      locked: !!model.locked,
      begin: !!model.begin,
      progress: !!model.progress,
      finalized: !!model.finalized,
      advance: Number(model.advance) || 0,
      requiredTime: Number(model.requiredTime) || 0,
    };
    this.progressChange.emit(model);
    this.userClassService.putUpdate(model.idClass, body).subscribe({
      error: () => this.dirty = true,
    });
  }

}
