export interface IGeneration {
    id: string;
    userId: number;
    memeId: string;
    name: string;
    gender: string;
    status: string;
    videoUrl?: string;
    errorMessage?: string;
    isFree: boolean;
    createdAt: Date;
    updatedAt: Date;
}