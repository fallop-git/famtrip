'use client';

import { useState, useEffect } from 'react';
import { useTrip } from '@/contexts/TripContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { FilterChips } from '@/components/FilterChips';
import { WeatherStrip } from '@/components/WeatherStrip';
import { ActivitySuggestionCard, ActivitySuggestion } from '@/components/ActivitySuggestionCard';
import { discoverActivities, getAvailableCategories } from '@/services/discoveryService';
import { getCurrentWeather, WeatherData } from '@/services/weatherService';
import { Sparkles, X, Calendar, Clock, Users } from 'lucide-react';

function getTripDays(startDate: string, endDate: string): Date[] {
    const days: Date[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        days.push(new Date(d));
    }
    return days;
}

import { Suspense } from 'react';

function DiscoverContent() {
    const { user } = useAuth();
    const { activeTrip, loading: tripLoading } = useTrip();
    const router = useRouter();
    const searchParams = useSearchParams();
    const preselectedDay = searchParams.get('day'); // e.g., "2026-01-19"

    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [activities, setActivities] = useState<ActivitySuggestion[]>([]);
    const [tripDays, setTripDays] = useState<Date[]>([]);
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [loadingActivities, setLoadingActivities] = useState(false);

    // Family preference filtering
    const [familyOnlyMode, setFamilyOnlyMode] = useState(false);
    const [hasKids, setHasKids] = useState(false);

    // Add to Day Modal State
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedActivity, setSelectedActivity] = useState<ActivitySuggestion | null>(null);
    const [selectedDay, setSelectedDay] = useState<Date | null>(null);
    const [selectedTimeSlot, setSelectedTimeSlot] = useState<'morning' | 'afternoon' | 'evening' | 'custom'>('morning');
    const [customTime, setCustomTime] = useState('10:00');

    // Sync selected day from URL param (e.g., /discover?day=2026-01-19)
    useEffect(() => {
        if (preselectedDay) {
            // Parse as local date to avoid timezone issues
            const [year, month, day] = preselectedDay.split('-').map(Number);
            setSelectedDay(new Date(year, month - 1, day));
        }
    }, [preselectedDay]);

    // Load family preferences to check for kids
    useEffect(() => {
        async function loadFamilyPreferences() {
            if (!user) return;
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists() && userDoc.data().familyId) {
                    const familyDoc = await getDoc(doc(db, 'families', userDoc.data().familyId));
                    if (familyDoc.exists()) {
                        const familyData = familyDoc.data();
                        // Check if family has preferences indicating kids
                        if (familyData.preferences?.hasPets !== undefined || familyData.memberCount > 2) {
                            setHasKids(true);
                            setFamilyOnlyMode(true); // Default to family-friendly for families with kids
                        }
                    }
                }
            } catch (error) {
                console.error('Error loading family preferences:', error);
            }
        }
        loadFamilyPreferences();
    }, [user]);

    // Load activities and weather based on active trip location
    useEffect(() => {
        async function loadData() {
            if (!activeTrip) {
                setActivities([]);
                setTripDays([]);
                setWeather(null);
                return;
            }

            setLoadingActivities(true);
            try {
                // Load activities using discovery service
                const discoveredActivities = await discoverActivities(activeTrip.location || '', {
                    category: selectedCategory || undefined,
                    familyFriendly: familyOnlyMode || undefined
                });
                setActivities(discoveredActivities);

                // Load weather
                const weatherData = await getCurrentWeather(activeTrip.location || '');
                setWeather(weatherData);

                // Set trip days
                if (activeTrip.startDate && activeTrip.endDate) {
                    setTripDays(getTripDays(activeTrip.startDate, activeTrip.endDate));
                }
            } catch (error) {
                console.error('Error loading discovery data:', error);
            } finally {
                setLoadingActivities(false);
            }
        }
        loadData();
    }, [activeTrip, selectedCategory, familyOnlyMode]);

    const openAddModal = (activity: ActivitySuggestion) => {
        setSelectedActivity(activity);
        if (!selectedDay) {
            setSelectedDay(tripDays[0] || null);
        }
        setSelectedTimeSlot('morning');
        setShowAddModal(true);
    };

    const getTimeFromSlot = (slot: string, custom: string): string => {
        switch (slot) {
            case 'morning': return '09:00';
            case 'afternoon': return '14:00';
            case 'evening': return '19:00';
            default: return custom;
        }
    };

    const handleAddToItinerary = async (addAsIdea: boolean = false) => {
        if (!activeTrip || !user || !selectedActivity) {
            return;
        }

        if (!addAsIdea && !selectedDay) {
            alert('Please select a day');
            return;
        }

        try {
            if (addAsIdea) {
                // Add as Idea (no schedule)
                await addDoc(collection(db, 'activities'), {
                    tripId: activeTrip.id,
                    name: selectedActivity.name,
                    description: selectedActivity.description,
                    location: selectedActivity.name,
                    category: selectedActivity.category,
                    startTime: '', // No time for ideas
                    createdBy: user.uid,
                    createdAt: serverTimestamp(),
                    status: 'idea',
                    imageUrl: selectedActivity.imageUrl || '',
                    votes: [],
                    source: 'discovery',
                    externalUrl: selectedActivity.externalUrl || ''
                });
                setShowAddModal(false);
                alert(`💡 "${selectedActivity.name}" added to Ideas! Vote on it with your family.`);
            } else {
                // Schedule immediately
                const time = getTimeFromSlot(selectedTimeSlot, customTime);
                const dateTime = new Date(selectedDay!);
                const [hours, minutes] = time.split(':').map(Number);
                dateTime.setHours(hours, minutes, 0, 0);

                await addDoc(collection(db, 'activities'), {
                    tripId: activeTrip.id,
                    name: selectedActivity.name,
                    description: selectedActivity.description,
                    location: selectedActivity.name,
                    category: selectedActivity.category,
                    startTime: dateTime.toISOString(),
                    createdBy: user.uid,
                    createdAt: serverTimestamp(),
                    status: 'scheduled',
                    imageUrl: selectedActivity.imageUrl || '',
                    source: 'discovery',
                    externalUrl: selectedActivity.externalUrl || ''
                });

                setShowAddModal(false);
                // Navigate to the day view
                router.push(`/trip/${activeTrip.id}/day/${selectedDay!.toISOString().split('T')[0]}`);
            }
        } catch (error) {
            console.error('Error adding activity:', error);
            alert('Failed to add activity. Please try again.');
        }
    };

    if (tripLoading) {
        return <div className="flex h-screen items-center justify-center">Loading...</div>;
    }

    if (!activeTrip) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">No Active Trip</h1>
                    <p className="text-gray-600 mb-4">Select or create a trip to discover activities</p>
                    <button
                        onClick={() => router.push('/trip/new')}
                        className="px-6 py-3 bg-coral text-white rounded-xl font-medium"
                    >
                        Create a Trip
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Discover Activities</h1>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                            📍 {activeTrip.location}
                        </p>
                    </div>
                    <div className="flex items-center gap-1 bg-teal text-white text-xs font-medium px-3 py-1 rounded-full">
                        <Sparkles size={14} />
                        AI-POWERED
                    </div>
                </div>

                {/* Family-Friendly Toggle */}
                {hasKids && (
                    <div className="flex items-center gap-3 bg-purple-50 p-3 rounded-lg">
                        <Users size={20} className="text-purple-600" />
                        <span className="text-sm text-purple-800">Family Mode</span>
                        <button
                            onClick={() => setFamilyOnlyMode(!familyOnlyMode)}
                            className={`ml-auto px-3 py-1 rounded-full text-sm font-medium transition-colors
                                ${familyOnlyMode
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-white text-purple-600 border border-purple-300'}`}
                        >
                            {familyOnlyMode ? 'On' : 'Off'}
                        </button>
                    </div>
                )}

                <FilterChips
                    categories={getAvailableCategories()}
                    selectedCategory={selectedCategory}
                    onSelect={setSelectedCategory}
                />

                <WeatherStrip
                    forecast={weather?.description || 'Loading...'}
                    temperature={weather ? `${weather.temp_c}°C` : '--'}
                    condition={weather?.condition || 'sunny'}
                />

                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-800">
                            Suggested Activities
                        </h2>
                        {loadingActivities && (
                            <span className="text-sm text-gray-400">Loading...</span>
                        )}
                    </div>

                    {activities.length === 0 && !loadingActivities ? (
                        <div className="text-center py-8 text-gray-500">
                            <p>No activities found for this filter.</p>
                            <button
                                onClick={() => { setSelectedCategory(null); setFamilyOnlyMode(false); }}
                                className="text-coral font-medium mt-2"
                            >
                                Clear filters
                            </button>
                        </div>
                    ) : (
                        activities.map(activity => (
                            <ActivitySuggestionCard
                                key={activity.id}
                                activity={activity}
                                onAddToItinerary={openAddModal}
                            />
                        ))
                    )}
                </div>
            </div>

            {/* Add to Day Modal */}
            {showAddModal && selectedActivity && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center">
                    <div className="bg-white rounded-t-2xl w-full max-w-md max-h-[70vh] overflow-y-auto mb-20">
                        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
                            <h3 className="font-semibold text-lg">Add to Itinerary</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-4 space-y-6">
                            <div className="flex gap-3 items-center bg-gray-50 p-3 rounded-lg">
                                <img src={selectedActivity.imageUrl} alt="" className="w-12 h-12 rounded object-cover" />
                                <div>
                                    <p className="font-medium">{selectedActivity.name}</p>
                                    <p className="text-sm text-gray-500">{selectedActivity.category}</p>
                                </div>
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <Calendar size={16} /> Select Day
                                </label>
                                {tripDays.length === 0 ? (
                                    <div className="text-center py-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
                                        <p>Trip dates not set.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2">
                                        {tripDays.map((day, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setSelectedDay(day)}
                                                className={`p-3 rounded-lg text-center transition-all
                                                    ${selectedDay?.toDateString() === day.toDateString()
                                                        ? 'bg-coral text-white'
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

                            {/* Action Buttons */}
                            <div className="space-y-3">
                                <button
                                    onClick={() => handleAddToItinerary(false)}
                                    disabled={!selectedDay}
                                    className="w-full py-4 bg-coral text-white rounded-xl font-semibold disabled:opacity-50"
                                >
                                    📅 Schedule for {selectedDay?.toLocaleDateString('en-NZ', { weekday: 'short', month: 'short', day: 'numeric' }) || 'Day'}
                                </button>
                                <button
                                    onClick={() => handleAddToItinerary(true)}
                                    className="w-full py-3 bg-amber-100 text-amber-700 rounded-xl font-medium hover:bg-amber-200 transition-colors"
                                >
                                    💡 Save as Idea (vote on it later)
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function DiscoverPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
            <DiscoverContent />
        </Suspense>
    );
}
