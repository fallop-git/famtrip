'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/types/trip';
import { Activity } from '@/types/activity';
import { Calendar, Clock, Trash2 } from 'lucide-react';

function getTripDays(startDate: string, endDate: string): Date[] {
    const days: Date[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        days.push(new Date(d));
    }
    return days;
}

export default function EditActivityPage() {
    const { user } = useAuth();
    const router = useRouter();
    const params = useParams<{ tripId: string; activityId: string }>();
    const { tripId, activityId } = params;

    const [trip, setTrip] = useState<Trip | null>(null);
    const [activity, setActivity] = useState<Activity | null>(null);
    const [tripDays, setTripDays] = useState<Date[]>([]);

    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [category, setCategory] = useState('other');
    const [selectedDay, setSelectedDay] = useState<Date | null>(null);
    const [timeSlot, setTimeSlot] = useState<'morning' | 'afternoon' | 'evening' | 'custom'>('custom');
    const [customTime, setCustomTime] = useState('10:00');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        async function loadData() {
            if (!tripId || !activityId) return;
            try {
                // Load trip
                const tripDoc = await getDoc(doc(db, 'trips', tripId));
                if (tripDoc.exists()) {
                    const tripData = { id: tripDoc.id, ...tripDoc.data() } as Trip;
                    setTrip(tripData);
                    if (tripData.startDate && tripData.endDate) {
                        setTripDays(getTripDays(tripData.startDate, tripData.endDate));
                    }
                }

                // Load activity
                const actDoc = await getDoc(doc(db, 'activities', activityId));
                if (actDoc.exists()) {
                    const actData = { id: actDoc.id, ...actDoc.data() } as Activity;
                    setActivity(actData);
                    setName(actData.name);
                    setLocation(actData.location || '');
                    setCategory(actData.category || 'other');

                    // Set day and time from startTime
                    if (actData.startTime) {
                        const dt = new Date(actData.startTime);
                        setSelectedDay(dt);
                        setCustomTime(`${dt.getHours().toString().padStart(2, '0')}:${dt.getMinutes().toString().padStart(2, '0')}`);
                    }
                }
            } catch (err) {
                console.error('Error loading data:', err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [tripId, activityId]);

    const getTimeFromSlot = (slot: string, custom: string): string => {
        switch (slot) {
            case 'morning': return '09:00';
            case 'afternoon': return '14:00';
            case 'evening': return '19:00';
            default: return custom;
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !activityId || !selectedDay) {
            setError('Please select a day');
            return;
        }

        setSaving(true);
        setError('');

        try {
            const time = getTimeFromSlot(timeSlot, customTime);
            const dateTime = new Date(selectedDay);
            const [hours, minutes] = time.split(':').map(Number);
            dateTime.setHours(hours, minutes, 0, 0);

            await updateDoc(doc(db, 'activities', activityId), {
                name: name.trim(),
                location: location.trim(),
                category,
                startTime: dateTime.toISOString()
            });
            router.push(`/trip/${tripId}`);
        } catch (err: any) {
            console.error("Error updating activity:", err);
            setError(err.message || 'Failed to update activity');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this activity?')) return;
        try {
            await deleteDoc(doc(db, 'activities', activityId));
            router.push(`/trip/${tripId}`);
        } catch (err) {
            console.error('Error deleting activity:', err);
            alert('Failed to delete activity');
        }
    };

    if (loading) return <div className="p-8">Loading...</div>;
    if (!activity) return <div className="p-8">Activity not found</div>;

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-8">
            <div className="max-w-xl mx-auto">
                <button
                    onClick={() => router.push(`/trip/${tripId}`)}
                    className="mb-6 text-sm text-gray-500 hover:text-gray-900"
                >
                    &larr; Back to Trip
                </button>

                <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-900">Edit Activity</h1>
                        <button
                            onClick={handleDelete}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                            title="Delete activity"
                        >
                            <Trash2 size={20} />
                        </button>
                    </div>

                    {error && (
                        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSave} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Activity Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-coral focus:ring-coral"
                            >
                                <option value="adventure">🏔️ Adventure</option>
                                <option value="outdoor">🌲 Outdoor</option>
                                <option value="food">🍔 Food</option>
                                <option value="culture">🏛️ Culture</option>
                                <option value="indoor">🏠 Indoor</option>
                                <option value="other">📌 Other</option>
                            </select>
                        </div>

                        {/* Day Selector */}
                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Calendar size={16} /> Which Day?
                            </label>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {tripDays.map((day, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setSelectedDay(day)}
                                        className={`p-3 rounded-lg text-center transition-all
                                            ${selectedDay?.toDateString() === day.toDateString()
                                                ? 'bg-coral text-white shadow-md'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        <div className="text-xs">{day.toLocaleDateString('en-NZ', { weekday: 'short' })}</div>
                                        <div className="text-lg font-bold">{day.getDate()}</div>
                                        <div className="text-xs">{day.toLocaleDateString('en-NZ', { month: 'short' })}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Time Slot */}
                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Clock size={16} /> When?
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {(['morning', 'afternoon', 'evening', 'custom'] as const).map(slot => (
                                    <button
                                        key={slot}
                                        type="button"
                                        onClick={() => setTimeSlot(slot)}
                                        className={`p-3 rounded-lg text-center transition-all
                                            ${timeSlot === slot ? 'bg-teal text-white shadow-md' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                                    >
                                        {slot === 'morning' && '🌅 Morning'}
                                        {slot === 'afternoon' && '☀️ Afternoon'}
                                        {slot === 'evening' && '🌙 Evening'}
                                        {slot === 'custom' && '⏰ Set Time'}
                                    </button>
                                ))}
                            </div>
                            {timeSlot === 'custom' && (
                                <input
                                    type="time"
                                    value={customTime}
                                    onChange={(e) => setCustomTime(e.target.value)}
                                    className="mt-3 w-full p-3 border rounded-lg focus:ring-2 focus:ring-coral"
                                />
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full py-4 bg-coral text-white rounded-xl font-semibold shadow-md hover:bg-orange-600 disabled:opacity-50 transition-all"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
