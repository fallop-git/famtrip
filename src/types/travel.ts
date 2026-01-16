export type TravelType = 'flight' | 'train' | 'accommodation' | 'car' | 'other';

export interface TravelItem {
    id: string;
    tripId: string;
    type: TravelType;
    name: string; // "Flight to London", "Hotel Ritz"
    reference?: string; // "BA123", "Conf #888"
    startDate: string; // ISO date-time
    endDate?: string; // ISO date-time (for checkout or arrival)
    location?: string; // "LHR T5", "123 Main St"
    link?: string; // URL
    notes?: string;
    createdAt?: any;
    createdBy?: string;
}
