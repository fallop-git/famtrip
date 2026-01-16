export interface Activity {
    id: string;
    tripId: string;
    name: string;
    description?: string;
    location: string;
    startTime: string; // ISO String, empty for ideas
    category: 'food' | 'adventure' | 'relax' | 'culture' | 'other';
    createdBy: string;
    status: 'idea' | 'scheduled';  // Ideas are unscheduled activities
    imageUrl?: string;
    votes?: string[];  // For voting on ideas
    isParallel?: boolean;
    parallelGroupId?: string;
    participants?: string[]; // User IDs of people joining this activity
}
