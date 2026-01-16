'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/types/trip';

interface TripContextType {
    activeTrip: Trip | null;
    trips: Trip[];
    loading: boolean;
    setActiveTrip: (trip: Trip | null) => void;
    refreshTrips: () => Promise<void>;
}

const TripContext = createContext<TripContextType>({
    activeTrip: null,
    trips: [],
    loading: true,
    setActiveTrip: () => { },
    refreshTrips: async () => { }
});

export function TripProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [activeTrip, setActiveTripState] = useState<Trip | null>(null);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(true);
    const [familyId, setFamilyId] = useState<string | null>(null);

    // Load family ID on user change
    useEffect(() => {
        async function loadFamilyId() {
            if (!user) {
                setFamilyId(null);
                setTrips([]);
                setActiveTripState(null);
                setLoading(false);
                return;
            }

            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists() && userDoc.data().familyId) {
                    setFamilyId(userDoc.data().familyId);
                } else {
                    setFamilyId(null);
                    setLoading(false);
                }
            } catch (error) {
                console.error('Error loading family ID:', error);
                setLoading(false);
            }
        }
        loadFamilyId();
    }, [user]);

    // Load trips when family ID is available
    useEffect(() => {
        if (familyId) {
            refreshTrips();
        }
    }, [familyId]);

    const refreshTrips = async () => {
        if (!familyId) return;

        setLoading(true);
        try {
            const tripsQuery = query(
                collection(db, 'trips'),
                where('familyId', '==', familyId)
            );
            const tripSnaps = await getDocs(tripsQuery);
            let tripList = tripSnaps.docs.map(d => ({ id: d.id, ...d.data() } as Trip));

            // Filter: has name, not archived, has dates
            tripList = tripList.filter(t =>
                t.name &&
                t.name.trim() !== '' &&
                !(t as any).archived &&
                t.startDate &&
                t.endDate
            );

            // Sort by relevance: in-progress > upcoming > recent
            const now = new Date();
            tripList.sort((a, b) => {
                const aStart = new Date(a.startDate);
                const aEnd = new Date(a.endDate);
                const bStart = new Date(b.startDate);
                const bEnd = new Date(b.endDate);

                // In-progress trips first
                const aInProgress = aStart <= now && now <= aEnd;
                const bInProgress = bStart <= now && now <= bEnd;
                if (aInProgress && !bInProgress) return -1;
                if (!aInProgress && bInProgress) return 1;

                // Upcoming trips next
                const aUpcoming = aStart > now;
                const bUpcoming = bStart > now;
                if (aUpcoming && !bUpcoming) return -1;
                if (!aUpcoming && bUpcoming) return 1;

                // Within same category, sort by start date
                return aStart.getTime() - bStart.getTime();
            });

            setTrips(tripList);

            // Auto-select if no active trip or active trip was removed
            if (tripList.length > 0 && (!activeTrip || !tripList.find(t => t.id === activeTrip.id))) {
                setActiveTripState(tripList[0]);
            } else if (tripList.length === 0) {
                setActiveTripState(null);
            }
        } catch (error) {
            console.error('Error loading trips:', error);
        } finally {
            setLoading(false);
        }
    };

    const setActiveTrip = (trip: Trip | null) => {
        setActiveTripState(trip);
        // Optionally persist to localStorage for page refresh
        if (trip) {
            localStorage.setItem('activeTripId', trip.id);
        } else {
            localStorage.removeItem('activeTripId');
        }
    };

    return (
        <TripContext.Provider value={{ activeTrip, trips, loading, setActiveTrip, refreshTrips }}>
            {children}
        </TripContext.Provider>
    );
}

export function useTrip() {
    const context = useContext(TripContext);
    if (!context) {
        throw new Error('useTrip must be used within a TripProvider');
    }
    return context;
}
