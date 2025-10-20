export interface IMeme {
    id: string;
    name: string;
    prompt: string;
    coverImage: string;
    status: 'active' | 'soon' | 'hidden';
}

