'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useFamily } from '@/hooks/useFamily';
import { useTrip } from '@/contexts/TripContext';

/**
 * Onboarding guard - checks user state and redirects appropriately
 * Order: Profile → Family → Trip → Trip View
 */
export function useOnboarding() {
    const { user, loading: authLoading } = useAuth();
    const { family, loading: familyLoading } = useFamily();
    const { trips, loading: tripLoading, activeTrip } = useTrip();
    const router = useRouter();
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        // Wait for all loading to complete
        if (authLoading || familyLoading || tripLoading) return;
        if (!user) return; // Let auth handle this
        if (checked) return;

        // Check onboarding status
        const needsProfile = !user.displayName;
        const needsFamily = !family;
        const needsTrip = family && trips.length === 0;

        if (needsProfile) {
            router.replace('/onboarding/profile');
        } else if (needsFamily) {
            router.replace('/onboarding/family');
        } else if (needsTrip) {
            router.replace('/onboarding/trip');
        }

        setChecked(true);
    }, [user, family, trips, authLoading, familyLoading, tripLoading, checked, router]);

    return {
        isLoading: authLoading || familyLoading || tripLoading,
        needsOnboarding: !checked,
        needsProfile: user && !user.displayName,
        needsFamily: user && !family,
        needsTrip: user && family && trips.length === 0,
    };
}
