export interface ICreateGeneration {
    userId: number;
    memeId: string;
    name: string;
    gender: 'male' | 'female';
    isFree: boolean;
}