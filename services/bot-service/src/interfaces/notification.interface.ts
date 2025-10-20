export interface INotification {
    type: 'generation_success' | 'generation_error';
    timestamp: string;
}

export interface ISuccessNotification extends INotification {
    type: 'generation_success';
    videoUrl: string;
    name?: string;
}

export interface IErrorNotification extends INotification {
    type: 'generation_error';
    errorMessage: string;
}