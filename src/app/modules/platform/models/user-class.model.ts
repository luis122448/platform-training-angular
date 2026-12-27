import { CommentModel } from "./comment-class.model";
import { BasicTeacherModel } from "./teacher.model";

export interface UserClassModel {

    idUser: number;
    idClass: number;
    idCourse?: number;
    typeClass: string;
    position: number;
    title: string;
    description: string;
    markdownContent: string;
    urlImage: string;
    idVideo: string;
    urlVideo: string;
    locked: boolean;
    begin: boolean;
    progress: boolean;
    finalized: boolean;
    advance: number;
    requiredTime: number;
    duration?: number | null;
    // YOUTUBE: idVideo is a YouTube id; HOSTED: GET /media-api/videos/{idMediaVideo} -> signed hlsUrl
    videoSource?: 'YOUTUBE' | 'HOSTED' | string;
    idMediaVideo?: string | null;
    // Viewing progress computed by the backend (POST /users-class/progress)
    lastPositionSeconds?: number;
    watchedRanges?: [number, number][];
    watchedSeconds?: number;
    progressPercent?: number;
    completed?: boolean;
    completedAt?: string | number[] | null;
    lastWatchedAt?: string | number[] | null;
    commentModelList: CommentModel[];
    teacherModel: BasicTeacherModel;

}

// Body for POST /users-class/progress: raw player observations only (the backend computes percent/completion)
export interface ClassProgressRequest {
    idClass: number;
    currentTime: number;
    duration: number;
    watchedRanges: [number, number][];
}

export interface ViewInfoClassModel {
    idClass: number;
    idCurse: number;
    isShow: boolean;
    isComplete: boolean;
    currentTimeVideo: string;
}

