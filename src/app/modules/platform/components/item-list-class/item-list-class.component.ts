import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { faCheck, faFlag, faPlay } from '@fortawesome/free-solid-svg-icons';
import { UserClassModel } from '../../models/user-class.model';
import { LearningProgressService } from '@platform-service/learning-progress.service';
import { ClassListRow } from '../list-class/list-class.component';

type ClassStatus = 'complete' | 'incomplete' | 'notShow';

@Component({
  selector: 'app-item-list-class',
  templateUrl: './item-list-class.component.html',
  styleUrls: ['./item-list-class.component.scss']
})
export class ItemListClassComponent implements OnChanges {

  @Input() objectUserClassModel: UserClassModel | null = null;
  @Input() row: ClassListRow | null = null;
  @Input() isCurrent = false;
  @Input() isOpenSidebar: boolean = false;
  status: ClassStatus = 'notShow';
  percent = 0;
  faCheck = faCheck;
  faFlag = faFlag;
  faPlay = faPlay;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['objectUserClassModel']) {
      this.updateStatus(this.objectUserClassModel);
    }
  }

  get isSection(): boolean {
    return this.objectUserClassModel?.typeClass === 'TAG';
  }

  get durationLabel(): string {
    const seconds = Math.round(Number(this.objectUserClassModel?.duration) || 0);
    if (seconds <= 0) {
      return '';
    }
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')} min`;
  }

  private updateStatus(c: UserClassModel | null): void {
    this.percent = LearningProgressService.classPercent(c);
    if (!c) {
      this.status = 'notShow';
    } else if (c.finalized || c.completed) {
      this.status = 'complete';
    } else if (this.percent > 0) {
      this.status = 'incomplete';
    } else {
      this.status = 'notShow';
    }
  }

}
