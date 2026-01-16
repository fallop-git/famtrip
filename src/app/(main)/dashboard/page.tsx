'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTrip } from '@/contexts/TripContext';

/**
 * Dashboard is deprecated - redirect to active trip or trips list
 */
export default function DashboardPage() {
    const { activeTrip, trips, loading } = useTrip();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;

        if (activeTrip) {
            // Go to active trip
            router.replace(`/trip/${activeTrip.id}`);
        } else if (trips.length > 0) {
            // Go to first trip
            router.replace(`/trip/${trips[0].id}`);
        } else {
            // No trips - go to create first trip
            router.replace('/trip/new');
        }
    }, [loading, activeTrip, trips, router]);

    return (
        <div className="flex h-screen items-center justify-center">
            <div className="text-center">
                <div className="animate-spin h-8 w-8 border-4 border-coral border-t-transparent rounded-full mx-auto mb-4" />
                <p className="text-gray-500">Loading your trip...</p>
            </div>
        </div>
    );
}
