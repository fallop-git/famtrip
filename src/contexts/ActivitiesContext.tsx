'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    collection,
    query,
    onSnapshot,
    addDoc,
    updateDoc,
    doc,
    deleteDoc,
    Timestamp,
    arrayUnion,
    arrayRemove
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from './AuthContext';

export interface Activity {
    id: string;
    name: string;
    description: string;
    location: string;
    votes: string[];
    createdBy: string;
    createdAt: Timestamp;
}

interface ActivitiesContextType {
    activities: Activity[];
    loading: boolean;
    addActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'votes' | 'createdBy'>) => Promise<void>;
    voteActivity: (activityId: string) => Promise<void>;
    deleteActivity: (activityId: string) => Promise<void>;
}

const ActivitiesContext = createContext<ActivitiesContextType | undefined>(undefined);

export function ActivitiesProvider({ children }: { children: React.ReactNode }) {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        if (!user) {
            setActivities([]);
            setLoading(false);
            return;
        }

        const q = query(collection(db, 'activities'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const activitiesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Activity[];
            setActivities(activitiesData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const addActivity = async (activityData: Omit<Activity, 'id' | 'createdAt' | 'votes' | 'createdBy'>) => {
        if (!user) return;
        try {
            await addDoc(collection(db, 'activities'), {
                ...activityData,
                votes: [],
                createdBy: user.uid,
                createdAt: Timestamp.now()
            });
        } catch (error) {
            console.error('Error adding activity:', error);
        }
    };

    const voteActivity = async (activityId: string) => {
        if (!user) return;
        const activityRef = doc(db, 'activities', activityId);
        const activity = activities.find(a => a.id === activityId);

        if (!activity) return;

        const hasVoted = activity.votes.includes(user.uid);

        try {
            await updateDoc(activityRef, {
                votes: hasVoted ? arrayRemove(user.uid) : arrayUnion(user.uid)
            });
        } catch (error) {
            console.error('Error voting on activity:', error);
        }
    };

    const deleteActivity = async (activityId: string) => {
        if (!user) return;
        try {
            await deleteDoc(doc(db, 'activities', activityId));
        } catch (error) {
            console.error('Error deleting activity:', error);
        }
    }

    return (
        <ActivitiesContext.Provider value={{ activities, loading, addActivity, voteActivity, deleteActivity }}>
            {children}
        </ActivitiesContext.Provider>
    );
}

export function useActivities() {
    const context = useContext(ActivitiesContext);
    if (context === undefined) {
        throw new Error('useActivities must be used within an ActivitiesProvider');
    }
    return context;
}
