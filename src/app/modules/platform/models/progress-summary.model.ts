// GET /module/progress: home page progress in one call
export interface CourseProgressSummary {
  idCourse: number;
  title: string;
  advance: number;
  totalClasses: number;
  finishedClasses: number;
  begin: boolean;
  finalized: boolean;
}

export interface ModuleProgressSummary {
  idModule: number;
  advance: number;
  courses: number;
  totalClasses: number;
  finishedClasses: number;
  begin: boolean;
  finalized: boolean;
  courseList: CourseProgressSummary[];
}

export interface ResumeClassSummary {
  idClass: number;
  idCourse: number;
  idModule: number;
  title: string;
  courseTitle: string;
  urlImage: string;
  progressPercent: number;
  lastPositionSeconds: number;
  duration: number | null;
  resume: boolean;
}

export interface ProgressSummaryModel {
  advance: number;
  totalClasses: number;
  finishedClasses: number;
  totalCourses: number;
  modules: ModuleProgressSummary[];
  resume: ResumeClassSummary | null;
}

// GET /media-api/videos/{id} (platform-training-server)
export interface MediaVideoModel {
  id: string;
  title: string;
  status: string;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  hlsUrl: string | null;
}
