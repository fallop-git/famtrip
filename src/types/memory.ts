import { Timestamp } from 'firebase/firestore';

export type MemoryType = 'photo' | 'video';

export interface Memory {
    id: string;
    tripId: string;
    url: string;
    thumbnailUrl?: string;
    caption?: string;
    type: MemoryType;
    uploadedBy: string; // User ID
    createdAt: Timestamp | Date | string; // Flexibility for serializable dates
}
