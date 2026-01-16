export interface Meal {
    id: string;
    tripId: string;
    name: string;
    type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
    date: string; // ISO date string YYYY-MM-DD
    location?: string;
    cookIds?: string[]; // UIDs of family members
    isDiningOut?: boolean;
    createdAt?: any;
    createdBy?: string;
}
