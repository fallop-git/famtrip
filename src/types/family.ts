export interface Family {
    id: string;
    name: string;
    inviteCode: string;
    createdAt: number;
    members: string[]; // UIDs
    admins: string[]; // UIDs
    preferences?: {
        kidFriendly: boolean;
        budget: 'low' | 'moderate' | 'high' | 'luxury';
    };
}

export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
    familyId?: string; // Link to Family
}
