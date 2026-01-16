'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useFamily } from '@/hooks/useFamily';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function NewTripPage() {
    const { user } = useAuth();
    const { family, loading: familyLoading } = useFamily();
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: '',
        location: '',
        startDate: '',
        endDate: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Redirect to family onboarding if no family
    useEffect(() => {
        if (!familyLoading && !family) {
            router.replace('/onboarding/family');
        }
    }, [family, familyLoading, router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !family) {
            return; // Guard handles redirect
        }

        // Validate dates are provided
        if (!formData.startDate || !formData.endDate) {
            setError('Please set both start and end dates for your trip.');
            return;
        }

        // Validate end date is after start date
        if (new Date(formData.endDate) < new Date(formData.startDate)) {
            setError('End date must be after start date.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const tripRef = await addDoc(collection(db, 'trips'), {
                ...formData,
                familyId: family.id,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
                status: 'planning'
            });
            // Navigate directly to the new trip
            router.push(`/trip/${tripRef.id}`);
        } catch (err: any) {
            console.error("Error creating trip:", err);
            setError(err.message || 'Failed to create trip');
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null; // AuthContext handles redirect usually

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-8">
            <div className="max-w-2xl mx-auto">
                <button
                    onClick={() => router.push('/dashboard')}
                    className="mb-6 text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1"
                >
                    &larr; Back to Dashboard
                </button>

                <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
                    <h1 className="text-2xl font-bold text-gray-900 mb-6">Plan a New Trip</h1>

                    {error && (
                        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Trip Name</label>
                            <input
                                name="name"
                                type="text"
                                placeholder="e.g. Summer Vacation, Weekend Getaway"
                                required
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral transition-colors"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
                            <input
                                name="location"
                                type="text"
                                placeholder="e.g. Hawaii, Paris, Grandma's House"
                                required
                                value={formData.location}
                                onChange={handleChange}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral transition-colors"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                                <input
                                    name="startDate"
                                    type="date"
                                    required
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral transition-colors"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                                <input
                                    name="endDate"
                                    type="date"
                                    required
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral transition-colors"
                                />
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 px-4 bg-coral text-white rounded-xl font-semibold shadow-md hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-coral focus:ring-offset-2 disabled:opacity-50 transition-all"
                            >
                                {loading ? 'Creating Trip...' : 'Create Trip'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
