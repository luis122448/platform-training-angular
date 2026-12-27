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
    commentModelList: CommentModel[];
    teacherModel: BasicTeacherModel;

}

// Body for PUT /users-class (backend keys the update on idClass)
export interface UserClassProgressModel {
    idClass: number;
    locked: boolean;
    begin: boolean;
    progress: boolean;
    finalized: boolean;
    advance: number;
    requiredTime: number;
}

export interface ViewInfoClassModel {
    idClass: number;
    idCurse: number;
    isShow: boolean;
    isComplete: boolean;
    currentTimeVideo: string;
}

