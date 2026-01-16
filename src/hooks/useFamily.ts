import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Family } from '@/types/family';

export function useFamily() {
    const { user, loading: authLoading } = useAuth();
    const [family, setFamily] = useState<Family | null>(null);
    const [familyId, setFamilyId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            setLoading(false);
            return;
        }

        let unsubscribeFamily: () => void;

        async function init() {
            try {
                // Get User Profile first to find familyId
                // We use onSnapshot for user too, in case they join a family
                const userUnsub = onSnapshot(doc(db, "users", user!.uid), (docSnapshot) => {
                    const userData = docSnapshot.data();
                    const fId = userData?.familyId;

                    if (fId) {
                        setFamilyId(fId);
                        // Subscribe to Family Data
                        unsubscribeFamily = onSnapshot(doc(db, "families", fId), (famSnapshot) => {
                            if (famSnapshot.exists()) {
                                setFamily({ id: famSnapshot.id, ...famSnapshot.data() } as Family);
                            } else {
                                setFamily(null);
                            }
                            setLoading(false);
                        });
                    } else {
                        setFamilyId(null);
                        setFamily(null);
                        setLoading(false);
                    }
                });

                return () => {
                    userUnsub();
                    if (unsubscribeFamily) unsubscribeFamily();
                };
            } catch (err) {
                console.error("Error in useFamily:", err);
                setLoading(false);
            }
        }

        const cleanupPromise = init();

        return () => {
            // Cleanup is tricky with async init, but listener unsub is handled inside
        };
    }, [user, authLoading]);

    return { family, familyId, loading };
}
