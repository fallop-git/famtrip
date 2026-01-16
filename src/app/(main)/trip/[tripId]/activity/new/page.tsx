'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Calendar, Clock } from 'lucide-react';

function getTripDays(startDate: string, endDate: string): Date[] {
    const days: Date[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        days.push(new Date(d));
    }
    return days;
}

export default function NewActivityPage() {
    const { user } = useAuth();
    const { activeTrip } = useTrip();
    const router = useRouter();
    const params = useParams<{ tripId: string }>();
    const tripId = params.tripId || activeTrip?.id;

    const searchParams = useSearchParams();
    const parallelGroupId = searchParams.get('parallelGroupId');
    const paramStartTime = searchParams.get('startTime');
    const paramDate = searchParams.get('date');

    const [tripDays, setTripDays] = useState<Date[]>([]);
    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [category, setCategory] = useState('other');
    const [selectedDay, setSelectedDay] = useState<Date | null>(null);
    const [timeSlot, setTimeSlot] = useState<'morning' | 'afternoon' | 'evening' | 'custom'>('morning');
    const [customTime, setCustomTime] = useState('10:00');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Use active trip if available, otherwise fetch from param
    const trip = activeTrip;

    useEffect(() => {
        if (trip?.startDate && trip?.endDate) {
            const days = getTripDays(trip.startDate, trip.endDate);
            setTripDays(days);

            // Pre-select day from param or default to first day
            if (paramDate) {
                const targetDate = new Date(paramDate);
                const matchingDay = days.find(d => d.toDateString() === targetDate.toDateString());
                setSelectedDay(matchingDay || days[0] || null);
            } else {
                setSelectedDay(days[0] || null);
            }
        }
    }, [trip, paramDate]);

    // Initialize time from param
    useEffect(() => {
        if (paramStartTime) {
            const date = new Date(paramStartTime);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            setTimeSlot('custom');
            setCustomTime(timeStr);
        }
    }, [paramStartTime]);

    const getTimeFromSlot = (slot: string, custom: string): string => {
        switch (slot) {
            case 'morning': return '09:00';
            case 'afternoon': return '14:00';
            case 'evening': return '19:00';
            default: return custom;
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !tripId) return;

        if (!name.trim()) {
            setError('Please enter an activity name');
            return;
        }

        if (!selectedDay) {
            setError('Please select a day');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const time = getTimeFromSlot(timeSlot, customTime);
            const dateTime = new Date(selectedDay);
            const [hours, minutes] = time.split(':').map(Number);
            dateTime.setHours(hours, minutes, 0, 0);

            await addDoc(collection(db, 'activities'), {
                name: name.trim(),
                location: location.trim(),
                category,
                startTime: dateTime.toISOString(),
                tripId: tripId,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
                // Add parallel fields if present
                ...(parallelGroupId ? {
                    parallelGroupId,
                    isParallel: true
                } : {})
            });
            router.push(`/trip/${tripId}`);
        } catch (err: any) {
            console.error("Error creating activity:", err);
            setError(err.message || 'Failed to create activity');
        } finally {
            setLoading(false);
        }
    };

    if (!user) return null;

    if (!trip) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">No Active Trip</h1>
                    <p className="text-gray-600 mb-4">Select a trip first using the dropdown above</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 p-4 md:p-8">
            <div className="max-w-xl mx-auto">
                <button
                    onClick={() => router.push(`/trip/${tripId}`)}
                    className="mb-6 text-sm text-gray-500 hover:text-gray-900"
                >
                    &larr; Back to Trip
                </button>

                <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Add Activity</h1>
                    <p className="text-gray-500 text-sm mb-6">
                        📍 {trip.location} • {trip.startDate} to {trip.endDate}
                    </p>

                    {error && (
                        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg text-sm">{error}</div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Activity Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Hiking, Dinner, Museum Visit"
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
                                placeholder="e.g. Sky Tower, Fergburger"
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

                        <div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Calendar size={16} /> Which Day? *
                            </label>
                            {tripDays.length === 0 ? (
                                <div className="text-center py-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
                                    Trip dates not set.
                                </div>
                            ) : (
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
                                            <div className="text-xs font-medium">{day.toLocaleDateString('en-NZ', { weekday: 'short' })}</div>
                                            <div className="text-lg font-bold">{day.getDate()}</div>
                                            <div className="text-xs">{day.toLocaleDateString('en-NZ', { month: 'short' })}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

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
                            disabled={loading || !selectedDay}
                            className="w-full py-4 bg-coral text-white rounded-xl font-semibold shadow-md hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {loading ? 'Adding...' : `Add to ${selectedDay?.toLocaleDateString('en-NZ', { weekday: 'short', month: 'short', day: 'numeric' }) || 'Trip'}`}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
