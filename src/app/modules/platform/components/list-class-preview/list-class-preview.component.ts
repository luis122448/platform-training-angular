import { Component, Input } from '@angular/core';
import { UserClassModel } from '@platform-model/user-class.model';
import { UserCourseModel } from '@platform-model/user-course.model';
import { LearningProgressService } from '@platform-service/learning-progress.service';

@Component({
  selector: 'app-list-class-preview',
  templateUrl: './list-class-preview.component.html',
  styleUrls: ['./list-class-preview.component.scss']
})
export class ListClassPreviewComponent {
  @Input() userCourseModel: UserCourseModel | undefined = undefined;
  @Input() listUserClassModel: UserClassModel[] = [];

  constructor() {

  }

  percent(item: UserClassModel): number {
    return LearningProgressService.classPercent(item);
  }

  get classCount(): number {
    return (this.listUserClassModel || []).filter(c => c.typeClass !== 'TAG').length;
  }

  // Seconds -> "m:ss min" / "h:mm:ss min"; empty when unknown
  formatDuration(seconds: number | null | undefined): string {
    if (!seconds || seconds <= 0) {
      return '';
    }
    const total = Math.round(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s} min` : `${m}:${s} min`;
  }

}
