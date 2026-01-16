export interface Trip {
    id: string;
    familyId: string;
    name: string;
    location: string;
    startDate: string; // ISO String for easier handling
    endDate: string;
    status: 'planning' | 'active' | 'archived';
    createdAt: number;
    createdBy: string;
}
