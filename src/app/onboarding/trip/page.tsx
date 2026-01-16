'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useFamily } from '@/hooks/useFamily';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { MapPin, Calendar, Plane } from 'lucide-react';

export default function OnboardingTripPage() {
    const { user } = useAuth();
    const { family } = useFamily();
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: '',
        location: '',
        startDate: '',
        endDate: ''
    });
    const [saving, setSaving] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCreate = async () => {
        if (!user || !family || !formData.name.trim() || !formData.location.trim()) return;
        if (!formData.startDate || !formData.endDate) return;

        setSaving(true);
        try {
            const tripRef = await addDoc(collection(db, 'trips'), {
                ...formData,
                familyId: family.id,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
                status: 'planning'
            });
            // Navigate to the new trip
            router.push(`/trip/${tripRef.id}`);
        } catch (error) {
            console.error('Error creating trip:', error);
            alert('Failed to create trip');
        } finally {
            setSaving(false);
        }
    };

    // Today's date in YYYY-MM-DD format for min date
    const today = new Date().toISOString().split('T')[0];

    return (
        <div className="min-h-screen bg-gradient-to-b from-amber-50 to-white flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-md">
                {/* Progress */}
                <div className="flex gap-2 mb-8 justify-center">
                    <div className="w-12 h-1 bg-coral rounded-full" />
                    <div className="w-12 h-1 bg-coral rounded-full" />
                    <div className="w-12 h-1 bg-coral rounded-full" />
                </div>

                <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Plane size={32} className="text-amber-600" />
                    </div>
                    <h1 className="text-3xl font-bold mb-2">Plan Your First Trip!</h1>
                    <p className="text-gray-500">Where is your family headed?</p>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-lg space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Trip Name
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="e.g., Summer Holiday 2026"
                            className="w-full p-4 border-2 rounded-xl focus:border-coral focus:ring-2 focus:ring-coral/20 outline-none"
                        />
                    </div>

                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                            <MapPin size={16} /> Destination
                        </label>
                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="e.g., Queenstown, New Zealand"
                            className="w-full p-4 border-2 rounded-xl focus:border-coral focus:ring-2 focus:ring-coral/20 outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Calendar size={16} /> Start
                            </label>
                            <input
                                type="date"
                                name="startDate"
                                value={formData.startDate}
                                onChange={handleChange}
                                min={today}
                                className="w-full p-3 border-2 rounded-xl focus:border-coral outline-none"
                            />
                        </div>
                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Calendar size={16} /> End
                            </label>
                            <input
                                type="date"
                                name="endDate"
                                value={formData.endDate}
                                onChange={handleChange}
                                min={formData.startDate || today}
                                className="w-full p-3 border-2 rounded-xl focus:border-coral outline-none"
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleCreate}
                        disabled={!formData.name.trim() || !formData.location.trim() || !formData.startDate || !formData.endDate || saving}
                        className="w-full py-4 bg-coral text-white rounded-xl font-semibold disabled:opacity-50 hover:bg-coral/90 transition-colors"
                    >
                        {saving ? 'Creating...' : '🎉 Start Planning!'}
                    </button>
                </div>
            </div>
        </div>
    );
}
