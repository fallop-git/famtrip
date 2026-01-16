export interface Chore {
    id: string;
    tripId: string;
    title: string;
    assignedTo: string; // User ID or 'unassigned'
    deadline?: string; // ISO date string
    completed: boolean;
    createdAt?: any;
    createdBy?: string;
}
