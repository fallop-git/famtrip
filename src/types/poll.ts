import { Timestamp } from 'firebase/firestore';

export interface PollOption {
    id: string;
    text: string;
    activityId?: string;  // Optional link to an activity
    votes: string[];      // Array of user UIDs who voted for this option
}

export interface Poll {
    id: string;
    tripId: string;
    question: string;
    options: PollOption[];
    createdBy: string;
    createdAt: Timestamp;
    status: 'open' | 'closed' | 'tied';
    deadline?: string;         // ISO date string
    winningOptionId?: string;  // Set when poll is closed
}

export type CreatePollInput = Omit<Poll, 'id' | 'createdAt' | 'createdBy' | 'status' | 'winningOptionId'>;
