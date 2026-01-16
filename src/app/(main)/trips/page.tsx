'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { useRouter } from 'next/navigation';
import { collection, query, where, getDocs, deleteDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/types/trip';
import { ChevronLeft, Plus, Trash2, Archive, Edit2, MapPin, Calendar } from 'lucide-react';

export default function ManageTripsPage() {
    const { user } = useAuth();
    const { trips, refreshTrips, setActiveTrip } = useTrip();
    const router = useRouter();
    const [deleting, setDeleting] = useState<string | null>(null);

    // Filter trips - treat undefined status as 'planning' for backwards compat
    const activeTrips = trips.filter(t => !t.status || t.status === 'active' || t.status === 'planning');
    const archivedTrips = trips.filter(t => t.status === 'archived');

    const handleDelete = async (tripId: string) => {
        if (!confirm('Delete this trip? This cannot be undone.')) return;

        setDeleting(tripId);
        try {
            // Delete all activities for this trip
            const activitiesQuery = query(collection(db, 'activities'), where('tripId', '==', tripId));
            const activitiesSnap = await getDocs(activitiesQuery);
            await Promise.all(activitiesSnap.docs.map(d => deleteDoc(d.ref)));

            // Delete trip
            await deleteDoc(doc(db, 'trips', tripId));
            refreshTrips();
        } catch (error) {
            console.error('Error deleting trip:', error);
            alert('Failed to delete trip');
        } finally {
            setDeleting(null);
        }
    };

    const handleArchive = async (tripId: string) => {
        try {
            await updateDoc(doc(db, 'trips', tripId), { status: 'archived' });
            refreshTrips();
        } catch (error) {
            console.error('Error archiving trip:', error);
        }
    };

    const handleUnarchive = async (tripId: string) => {
        try {
            await updateDoc(doc(db, 'trips', tripId), { status: 'planning' });
            refreshTrips();
        } catch (error) {
            console.error('Error unarchiving trip:', error);
        }
    };

    const handleSelectTrip = (trip: Trip) => {
        setActiveTrip(trip);
        router.push(`/trip/${trip.id}`);
    };

    const formatDateRange = (start: string, end: string) => {
        const s = new Date(start);
        const e = new Date(end);
        return `${s.toLocaleDateString('en-NZ', { month: 'short', day: 'numeric' })} - ${e.toLocaleDateString('en-NZ', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    };

    return (
        <div className="p-4 max-w-2xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full">
                    <ChevronLeft size={24} />
                </button>
                <h1 className="text-2xl font-bold">Manage Trips</h1>
            </div>

            {/* New Trip Button */}
            <button
                onClick={() => router.push('/trip/new')}
                className="w-full py-4 mb-6 bg-coral text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-coral/90 transition-colors"
            >
                <Plus size={20} />
                Create New Trip
            </button>

            {/* Active Trips */}
            <section className="mb-8">
                <h2 className="text-lg font-semibold mb-3 text-gray-700">Active Trips</h2>
                {activeTrips.length === 0 ? (
                    <div className="bg-white rounded-xl p-6 text-center text-gray-500 border-2 border-dashed">
                        No active trips. Create one to get started!
                    </div>
                ) : (
                    <div className="space-y-3">
                        {activeTrips.map(trip => (
                            <div
                                key={trip.id}
                                className="bg-white rounded-xl p-4 border border-gray-200 hover:border-coral/30 transition-colors"
                            >
                                <div className="flex items-start justify-between">
                                    <button
                                        onClick={() => handleSelectTrip(trip)}
                                        className="flex-1 text-left"
                                    >
                                        <h3 className="font-semibold text-gray-900">{trip.name}</h3>
                                        <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                            <MapPin size={14} /> {trip.location}
                                        </p>
                                        <p className="text-sm text-gray-400 flex items-center gap-1 mt-1">
                                            <Calendar size={14} /> {formatDateRange(trip.startDate, trip.endDate)}
                                        </p>
                                    </button>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleArchive(trip.id)}
                                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                                            title="Archive"
                                        >
                                            <Archive size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(trip.id)}
                                            disabled={deleting === trip.id}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            title="Delete"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Archived Trips */}
            {archivedTrips.length > 0 && (
                <section>
                    <h2 className="text-lg font-semibold mb-3 text-gray-500">Archived</h2>
                    <div className="space-y-3 opacity-75">
                        {archivedTrips.map(trip => (
                            <div
                                key={trip.id}
                                className="bg-gray-50 rounded-xl p-4 border border-gray-200"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h3 className="font-medium text-gray-600">{trip.name}</h3>
                                        <p className="text-sm text-gray-400">{trip.location}</p>
                                    </div>
                                    <button
                                        onClick={() => handleUnarchive(trip.id)}
                                        className="text-sm text-coral hover:underline"
                                    >
                                        Restore
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
