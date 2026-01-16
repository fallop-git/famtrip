'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { useFamily } from '@/hooks/useFamily';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, where, getDocs, deleteDoc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/types/trip';
import { Activity } from '@/types/activity';
import { UserProfile } from '@/types/family';
import { getForecast, ForecastDay, storeHistoricalWeather, getCurrentWeather } from '@/services/weatherService';
import { subscribeToPollsForTrip } from '@/services/pollService';
import { Poll } from '@/types/poll';
import { PollCard } from '@/components/PollCard';
import { CreatePollForm } from '@/components/CreatePollForm';
import { IdeasSection } from '@/components/IdeasSection';
import { ChoresList } from './chores/ChoresList';
import { MealsList } from './meals/MealsList';
import { TravelList } from './travel/TravelList';
import { MemoryGallery } from '@/components/memories/MemoryGallery';
import { ParallelGroup } from '@/components/ParallelGroup';
import { DestinationBackground, useDestinationTheme } from '@/components/DestinationBackground';
import { Trash2, Archive, MoreVertical, Sun, Cloud, CloudRain, CloudSun, Snowflake, Utensils, Car, Droplets, Wind, X, Sunrise, Sunset, Vote, Lightbulb, CheckSquare, Split, RefreshCw } from 'lucide-react';

function getTripDays(startDate: string, endDate: string): Date[] {
    const days: Date[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        days.push(new Date(d));
    }
    return days;
}

// Weather icon component based on condition
const WeatherIcon = ({ condition }: { condition: string }) => {
    switch (condition) {
        case 'sunny': return <Sun size={16} className="text-yellow-500" />;
        case 'cloudy': return <Cloud size={16} className="text-gray-400" />;
        case 'rainy': return <CloudRain size={16} className="text-blue-400" />;
        case 'partly_cloudy': return <CloudSun size={16} className="text-yellow-400" />;
        case 'snowy': return <Snowflake size={16} className="text-blue-200" />;
        default: return <Sun size={16} className="text-yellow-500" />;
    }
};

export default function TripMultiDayPage() {
    const { user } = useAuth();
    const { activeTrip, refreshTrips } = useTrip();
    const router = useRouter();
    const params = useParams<{ tripId: string }>();
    const tripId = params.tripId;

    const [trip, setTrip] = useState<Trip | null>(null);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [tripDays, setTripDays] = useState<Date[]>([]);
    const [forecast, setForecast] = useState<ForecastDay[]>([]);
    const [loading, setLoading] = useState(true);
    const [showMenu, setShowMenu] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [selectedDay, setSelectedDay] = useState<Date | null>(null);
    const [showWeatherPopup, setShowWeatherPopup] = useState(false);
    const [popupWeather, setPopupWeather] = useState<ForecastDay | null>(null);
    const [polls, setPolls] = useState<Poll[]>([]);
    const [showCreatePoll, setShowCreatePoll] = useState(false);
    const [activeTab, setActiveTab] = useState<'schedule' | 'ideas' | 'chores' | 'meals' | 'travel' | 'memories'>('schedule');
    const [showScheduleIdea, setShowScheduleIdea] = useState<Activity | null>(null);

    // Family Data
    const { family } = useFamily();
    const [familyMembers, setFamilyMembers] = useState<UserProfile[]>([]);

    // Fetch Family Members
    useEffect(() => {
        async function fetchMembers() {
            if (!family?.members) return;
            try {
                const promises = family.members.map(uid => getDoc(doc(db, 'users', uid)));
                const snapshots = await Promise.all(promises);
                const profiles = snapshots.map(snap => ({ uid: snap.id, ...snap.data() } as UserProfile));
                setFamilyMembers(profiles);
            } catch (err) {
                console.error("Error fetching trip members:", err);
            }
        }
        if (family) fetchMembers();
    }, [family]);

    useEffect(() => {
        if (!user || !tripId) return;

        async function fetchTrip() {
            try {
                const tripRef = doc(db, 'trips', tripId);
                const tripSnap = await getDoc(tripRef);

                if (tripSnap.exists()) {
                    const tripData = { id: tripSnap.id, ...tripSnap.data() } as Trip;
                    setTrip(tripData);

                    if (tripData.startDate && tripData.endDate) {
                        const days = getTripDays(tripData.startDate, tripData.endDate);
                        setTripDays(days);
                        // Select today if within trip, otherwise first day
                        const today = new Date();
                        const matchingDay = days.find(d => d.toDateString() === today.toDateString());
                        setSelectedDay(matchingDay || days[0]);
                    }

                    // Get Activities
                    const q = query(collection(db, 'activities'), where('tripId', '==', tripId));
                    const actSnaps = await getDocs(q);
                    const actList = actSnaps.docs.map(d => ({ id: d.id, ...d.data() } as Activity));
                    actList.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
                    setActivities(actList);

                    // Get weather forecast from Open-Meteo
                    if (tripData.location) {
                        const weatherForecast = await getForecast(tripData.location, 16);
                        setForecast(weatherForecast);

                        // Store today's weather if trip is active
                        const today = new Date().toISOString().split('T')[0];
                        if (tripData.startDate <= today && today <= tripData.endDate) {
                            const currentWeather = await getCurrentWeather(tripData.location);
                            await storeHistoricalWeather(tripId, today, currentWeather);
                        }
                    }
                } else {
                    router.push('/dashboard');
                }
            } catch (error) {
                console.error("Error loading trip:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchTrip();

        // Subscribe to polls for this trip
        const unsubscribePolls = subscribeToPollsForTrip(tripId, (pollsData) => {
            setPolls(pollsData);
        });

        return () => {
            unsubscribePolls();
        };
    }, [user, tripId, router]);

    const handleDelete = async () => {
        if (!trip) return;
        setShowMenu(false);
        setDeleting(true);
        try {
            const activitiesQuery = query(collection(db, 'activities'), where('tripId', '==', trip.id));
            const actSnaps = await getDocs(activitiesQuery);
            await Promise.all(actSnaps.docs.map(d => deleteDoc(doc(db, 'activities', d.id))));
            await deleteDoc(doc(db, 'trips', trip.id));
            await refreshTrips();
            router.push('/dashboard');
        } catch (error) {
            console.error('Error deleting trip:', error);
            alert('Failed to delete trip. Check console for details.');
            setDeleting(false);
        }
    };

    const handleArchive = async () => {
        if (!trip) return;
        try {
            await updateDoc(doc(db, 'trips', trip.id), { archived: true });
            await refreshTrips();
            router.push('/dashboard');
        } catch (error) {
            console.error('Error archiving trip:', error);
            alert('Failed to archive trip');
        }
    };

    const handleJoinActivity = async (activityId: string) => {
        if (!user) return;
        try {
            const activityRef = doc(db, 'activities', activityId);
            const activity = activities.find(a => a.id === activityId);
            if (!activity) return;

            const currentParticipants = activity.participants || [];
            let newParticipants;

            if (currentParticipants.includes(user.uid)) {
                // Leave
                newParticipants = currentParticipants.filter(id => id !== user.uid);
            } else {
                // Join (and potentially leave others in same group)
                if (activity.parallelGroupId) {
                    // Find other activities in this group
                    const groupActivities = activities.filter(a => a.parallelGroupId === activity.parallelGroupId && a.id !== activityId);

                    // Remove user from others
                    for (const otherAct of groupActivities) {
                        if (otherAct.participants?.includes(user.uid)) {
                            const otherRef = doc(db, 'activities', otherAct.id);
                            await updateDoc(otherRef, {
                                participants: (otherAct.participants || []).filter(id => id !== user.uid)
                            });
                        }
                    }
                }
                newParticipants = [...currentParticipants, user.uid];
            }

            await updateDoc(activityRef, { participants: newParticipants });

            // Optimistic update
            setActivities(prev => prev.map(a => {
                if (a.id === activityId) {
                    return { ...a, participants: newParticipants };
                }
                // Also update others in group if we joined
                if (activity.parallelGroupId && !currentParticipants.includes(user.uid)) {
                    if (a.parallelGroupId === activity.parallelGroupId && a.id !== activityId) {
                        return { ...a, participants: (a.participants || []).filter(id => id !== user.uid) };
                    }
                }
                return a;
            }));

        } catch (error) {
            console.error('Error joining activity:', error);
            alert('Failed to update participation');
        }
    };

    const handleAddAlternative = async (originalActivity: Activity) => {
        const groupId = originalActivity.parallelGroupId || crypto.randomUUID();

        // If original doesn't have group ID yet, update it
        if (!originalActivity.parallelGroupId) {
            await updateDoc(doc(db, 'activities', originalActivity.id), {
                parallelGroupId: groupId,
                isParallel: true
            });
        }

        // Navigate to create new activity with predefined params
        router.push(`/trip/${trip?.id}/activity/new?parallelGroupId=${groupId}&startTime=${originalActivity.startTime}&date=${originalActivity.startTime.split('T')[0]}`);
    };

    const getActivitiesForDay = (day: Date) => {
        return activities.filter(a => {
            const actDate = new Date(a.startTime);
            return actDate.toDateString() === day.toDateString();
        });
    };

    const handlePollClosed = async (poll: Poll, winnerId: string | null) => {
        if (!winnerId || !user) return;

        const winnerOption = poll.options.find(o => o.id === winnerId);
        if (!winnerOption) return;

        // Check for duplicates
        if (activities.some(a => a.name === winnerOption.text)) return;

        try {
            const docRef = await addDoc(collection(db, 'activities'), {
                tripId: poll.tripId,
                name: winnerOption.text,
                location: 'TBD',
                startTime: '', // No specific time, so it's an idea
                category: 'other',
                createdBy: user.uid,
                status: 'idea',
                isParallel: false,
                participants: []
            });

            // Optimistically update list
            const newActivity: Activity = {
                id: docRef.id,
                tripId: poll.tripId,
                name: winnerOption.text,
                location: 'TBD',
                startTime: '',
                category: 'other',
                createdBy: user.uid,
                status: 'idea',
                isParallel: false,
                participants: []
            };

            setActivities(prev => [...prev, newActivity]);
            // Switch to Ideas tab to show user
            setActiveTab('ideas');
        } catch (error) {
            console.error('Error auto-creating activity from poll:', error);
        }
    };



    if (loading) return <div className="p-8 text-center">Loading trip...</div>;
    if (!trip) return null;

    return (
        <div className="bg-gray-50 min-h-screen pb-20">
            {/* Destination Background Pattern */}
            <DestinationBackground showPattern={true} />

            <div className="max-w-4xl mx-auto p-4">
                {/* Hero Header with Destination Theme */}
                <TripHeroHeader
                    trip={trip}
                    showMenu={showMenu}
                    setShowMenu={setShowMenu}
                    handleArchive={handleArchive}
                    setShowDeleteConfirm={setShowDeleteConfirm}
                />

                {/* Horizontal Day Selector - Matches Mockup */}
                <div className="bg-white rounded-2xl shadow-sm p-4 mb-6">
                    <div className="flex gap-2 overflow-x-auto pb-2">
                        {tripDays.map((day, idx) => {
                            const dayActivities = getActivitiesForDay(day);
                            const dateStr = day.toISOString().split('T')[0];
                            const dayForecast = forecast.find(f => f.date === dateStr);
                            const weather = dayForecast?.condition || 'sunny';
                            const isSelected = selectedDay?.toDateString() === day.toDateString();
                            const isToday = day.toDateString() === new Date().toDateString();

                            return (
                                <button
                                    key={idx}
                                    onClick={() => setSelectedDay(day)}
                                    className={`flex-shrink-0 flex flex-col items-center p-3 rounded-xl min-w-[70px] transition-all
                                        ${isSelected ? 'bg-coral text-white shadow-lg' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'}`}
                                >
                                    <span className="text-xs font-medium">
                                        {day.toLocaleDateString('en-NZ', { weekday: 'short' })}
                                    </span>
                                    <span className="text-xl font-bold my-1">{day.getDate()}</span>
                                    <div className="flex items-center gap-1">
                                        <WeatherIcon condition={weather} />
                                        {dayForecast && (
                                            <span
                                                onClick={(e) => { e.stopPropagation(); setPopupWeather(dayForecast); setShowWeatherPopup(true); }}
                                                className="text-xs underline cursor-pointer"
                                            >
                                                {dayForecast.maxtemp_c}°
                                            </span>
                                        )}
                                        {dayActivities.length > 0 && (
                                            <span className={`text-xs font-medium rounded-full px-1.5 py-0.5 
                                                ${isSelected ? 'bg-white/20' : 'bg-coral/10 text-coral'}`}>
                                                {dayActivities.length}
                                            </span>
                                        )}
                                    </div>
                                    {isToday && (
                                        <span className={`text-[10px] mt-1 ${isSelected ? 'text-white/80' : 'text-coral'}`}>
                                            Today
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Activity Icons Summary */}
                    {selectedDay && (
                        <div className="flex justify-center gap-6 mt-4 pt-4 border-t text-gray-400">
                            <div className="flex flex-col items-center" title="Activities">
                                <span className="text-2xl">🏖️</span>
                                <span className="text-xs">{getActivitiesForDay(selectedDay).length}</span>
                            </div>
                            <div className="flex flex-col items-center" title="Meals">
                                <Utensils size={24} />
                                <span className="text-xs">
                                    {/* Placeholder count */}
                                    -
                                </span>
                            </div>
                            <div className="flex flex-col items-center" title="Chores">
                                <span className="text-2xl">🧹</span>
                                <span className="text-xs">
                                    {/* This count would ideally come from chores collection, using placeholder */}
                                    -
                                </span>
                            </div>
                            <div className="flex flex-col items-center" title="Travel">
                                <Car size={24} />
                                <span className="text-xs">0</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* View Full Day Button */}
                {selectedDay && (
                    <button
                        onClick={() => router.push(`/trip/${trip.id}/day/${selectedDay.toISOString().split('T')[0]}`)}
                        className="w-full py-4 bg-coral text-white rounded-2xl font-semibold text-lg shadow-md hover:bg-orange-600 transition-colors mb-6"
                    >
                        View Full Day
                    </button>
                )}

                {/* Quick Actions */}
                <div className="flex gap-3 mb-6">
                    <button
                        onClick={() => router.push(`/trip/${trip.id}/activity/new`)}
                        className="flex-1 py-3 bg-white border-2 border-coral text-coral rounded-xl font-medium hover:bg-coral hover:text-white transition-colors"
                    >
                        + Add Activity
                    </button>
                    <button
                        onClick={() => router.push('/discover')}
                        className="flex-1 py-3 bg-teal text-white rounded-xl font-medium hover:bg-teal-600 transition-colors"
                    >
                        🔍 Discover
                    </button>
                </div>

                {/* Polls Section */}
                <div className="mb-6">
                    <div className="flex justify-between items-center mb-3">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            🗳️ Family Votes
                        </h2>
                        <button
                            onClick={() => setShowCreatePoll(true)}
                            className="text-sm text-coral font-medium hover:underline"
                        >
                            + Create Poll
                        </button>
                    </div>

                    {polls.filter(p => p.status === 'open' || p.status === 'tied').length === 0 ? (
                        <div className="bg-white rounded-2xl p-6 text-center border-2 border-dashed border-gray-200">
                            <p className="text-gray-500 mb-2">No active polls</p>
                            <button
                                onClick={() => setShowCreatePoll(true)}
                                className="text-coral font-medium"
                            >
                                Create one to help decide activities
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {polls.filter(p => p.status !== 'closed').map(poll => (
                                <PollCard
                                    key={poll.id}
                                    poll={poll}
                                    onPollClosed={(winnerId) => handlePollClosed(poll, winnerId)}
                                    familyMembers={familyMembers}
                                />
                            ))}
                        </div>
                    )}

                    {/* Show closed polls collapsed */}
                    {polls.filter(p => p.status === 'closed').length > 0 && (
                        <details className="mt-3">
                            <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
                                {polls.filter(p => p.status === 'closed').length} decided polls
                            </summary>
                            <div className="mt-2 space-y-3">
                                {polls.filter(p => p.status === 'closed').map(poll => (
                                    <PollCard
                                        key={poll.id}
                                        poll={poll}
                                        onPollClosed={(winnerId) => handlePollClosed(poll, winnerId)}
                                        familyMembers={familyMembers}
                                    />
                                ))}
                            </div>
                        </details>
                    )}
                </div>

                {/* Schedule / Ideas Tab Switcher */}
                <div className="sticky top-0 z-30 bg-gray-50 py-2 mb-4 -mx-4 px-4 overflow-x-auto no-scrollbar">
                    <div className="flex gap-2 min-w-max">
                        <button
                            onClick={() => setActiveTab('schedule')}
                            data-testid="tab-schedule"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'schedule'
                                ? 'bg-coral text-white shadow-md shadow-coral/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            📅 Schedule
                            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'schedule' ? 'bg-white/20' : 'bg-gray-200'
                                }`}>
                                {activities.filter(a => a.status !== 'idea').length}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('ideas')}
                            data-testid="tab-ideas"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'ideas'
                                ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            💡 Ideas
                            <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'ideas' ? 'bg-white/20' : 'bg-amber-100 text-amber-700'
                                }`}>
                                {activities.filter(a => a.status === 'idea').length}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('chores')}
                            data-testid="tab-chores"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'chores'
                                ? 'bg-violet-500 text-white shadow-md shadow-violet-500/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            🧹 Chores
                        </button>
                        <button
                            onClick={() => setActiveTab('meals')}
                            data-testid="tab-meals"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'meals'
                                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            🍽️ Meals
                        </button>
                        <button
                            onClick={() => setActiveTab('travel')}
                            data-testid="tab-travel"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'travel'
                                ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            ✈️ Travel
                        </button>
                        <button
                            onClick={() => setActiveTab('memories')}
                            data-testid="tab-memories"
                            className={`px-4 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'memories'
                                ? 'bg-pink-500 text-white shadow-md shadow-pink-500/20'
                                : 'bg-white text-gray-600 hover:bg-gray-100 border border-transparent'
                                }`}
                        >
                            📸 Memories
                        </button>
                    </div>
                </div>

                {/* Ideas Section */}
                {activeTab === 'ideas' && (
                    <div className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex justify-between items-center mb-3">
                            <h2 className="text-lg font-semibold">Vote on Ideas</h2>
                            <button
                                onClick={() => router.push('/discover')}
                                className="text-sm text-coral font-medium"
                            >
                                + Find Ideas
                            </button>
                        </div>
                        <IdeasSection
                            ideas={activities.filter(a => a.status === 'idea')}
                            onScheduleIdea={(idea) => setShowScheduleIdea(idea)}
                            familyMemberCount={4}
                        />
                    </div>
                )}

                {/* Chores Section */}
                {activeTab === 'chores' && (
                    <div className="bg-white rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <ChoresList familyMembers={familyMembers} />
                    </div>
                )}

                {/* Meals Section */}
                {activeTab === 'meals' && (
                    <div className="bg-white rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <MealsList familyMembers={familyMembers} />
                    </div>
                )}

                {/* Travel Section */}
                {activeTab === 'travel' && (
                    <div className="bg-white rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <TravelList />
                    </div>
                )}

                {/* Memories Section */}
                {activeTab === 'memories' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <MemoryGallery familyMembers={familyMembers} />
                    </div>
                )}

                {/* Activities List for Selected Day */}
                {activeTab === 'schedule' && selectedDay && (
                    <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 border-b flex justify-between items-center">
                            <h2 className="font-semibold text-lg">
                                {selectedDay.toLocaleDateString('en-NZ', { weekday: 'long', month: 'short', day: 'numeric' })}
                            </h2>
                            <span className="text-sm text-gray-500">{getActivitiesForDay(selectedDay).length} activities</span>
                        </div>

                        {getActivitiesForDay(selectedDay).length === 0 ? (
                            <div className="p-8 text-center text-gray-500">
                                <p>No activities planned for this day</p>
                                <button
                                    onClick={() => router.push(`/trip/${trip.id}/activity/new`)}
                                    className="text-coral font-medium mt-2"
                                >
                                    Add one now
                                </button>
                            </div>
                        ) : (
                            <div className="divide-y relative">
                                {(() => {
                                    const dayActivities = getActivitiesForDay(selectedDay);
                                    const processedIds = new Set<string>();
                                    const nodes = [];

                                    for (const activity of dayActivities) {
                                        if (processedIds.has(activity.id)) continue;

                                        if (activity.parallelGroupId) {
                                            // Render group
                                            const group = dayActivities.filter(a => a.parallelGroupId === activity.parallelGroupId);
                                            group.forEach(g => processedIds.add(g.id));

                                            nodes.push(
                                                <ParallelGroup
                                                    key={`group-${activity.parallelGroupId}`}
                                                    activities={group}
                                                    currentUserId={user?.uid || ''}
                                                    onJoin={handleJoinActivity}
                                                    onEdit={(id) => router.push(`/trip/${trip.id}/activity/${id}/edit`)}
                                                    familyMembers={familyMembers}
                                                />
                                            );
                                        } else {
                                            // Render single
                                            processedIds.add(activity.id);
                                            nodes.push(
                                                <div key={activity.id} className="p-4 flex gap-4 hover:bg-gray-50 group">
                                                    <div className="w-14 text-center">
                                                        <div className="font-bold text-gray-900">
                                                            {new Date(activity.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </div>
                                                    <div className="flex-grow">
                                                        <h3 className="font-medium text-gray-900">{activity.name}</h3>
                                                        <p className="text-sm text-gray-500">{activity.location}</p>
                                                    </div>
                                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={() => handleAddAlternative(activity)}
                                                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg"
                                                            title="Add alternative option"
                                                            aria-label={`Add alternative to ${activity.name}`}
                                                        >
                                                            <Split size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => router.push(`/trip/${trip.id}/activity/${activity.id}/edit`)}
                                                            className="text-xs text-blue-600 hover:underline px-2"
                                                        >
                                                            Edit
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        }
                                    }
                                    return nodes;
                                })()}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Trip?</h3>
                        <p className="text-gray-600 mb-6">
                            This will permanently delete "{trip.name}" and all its activities. This cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => { setShowDeleteConfirm(false); handleDelete(); }}
                                disabled={deleting}
                                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 disabled:opacity-50"
                            >
                                {deleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Poll Modal */}
            {showCreatePoll && (
                <CreatePollForm
                    tripId={trip.id}
                    onClose={() => setShowCreatePoll(false)}
                />
            )}

            {/* Weather Popup Modal */}
            {showWeatherPopup && popupWeather && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowWeatherPopup(false)}>
                    <div className="bg-white rounded-2xl p-5 max-w-sm w-full" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold">Weather Details</h3>
                            <button onClick={() => setShowWeatherPopup(false)} className="p-1 hover:bg-gray-100 rounded">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="text-center mb-4">
                            <p className="text-sm text-gray-500 mb-1">{popupWeather.date}</p>
                            <div className="flex items-center justify-center gap-3">
                                <WeatherIcon condition={popupWeather.condition} />
                                <span className="text-3xl font-bold">{popupWeather.maxtemp_c}° / {popupWeather.mintemp_c}°</span>
                            </div>
                            <p className="text-gray-600 mt-1">{popupWeather.description}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-blue-50 rounded-xl p-3 text-center">
                                <Droplets size={20} className="mx-auto text-blue-500 mb-1" />
                                <p className="font-semibold">{popupWeather.precipitation_mm || 0}mm</p>
                                <p className="text-xs text-gray-500">{popupWeather.precipitation_probability || 0}% chance</p>
                            </div>
                            <div className="bg-gray-50 rounded-xl p-3 text-center">
                                <Wind size={20} className="mx-auto text-gray-500 mb-1" />
                                <p className="font-semibold">{popupWeather.wind_max_kph || 0} km/h</p>
                                <p className="text-xs text-gray-500">Max wind</p>
                            </div>
                            <div className="bg-yellow-50 rounded-xl p-3 text-center">
                                <Sunrise size={20} className="mx-auto text-orange-400 mb-1" />
                                <p className="font-semibold">{popupWeather.sunrise || '--:--'}</p>
                                <p className="text-xs text-gray-500">Sunrise</p>
                            </div>
                            <div className="bg-purple-50 rounded-xl p-3 text-center">
                                <Sunset size={20} className="mx-auto text-purple-400 mb-1" />
                                <p className="font-semibold">{popupWeather.sunset || '--:--'}</p>
                                <p className="text-xs text-gray-500">Sunset</p>
                            </div>
                        </div>

                        {popupWeather.uv_index !== undefined && popupWeather.uv_index >= 6 && (
                            <div className="mt-3 bg-orange-100 text-orange-700 rounded-lg p-3 text-center text-sm">
                                ⚠️ High UV Index: {popupWeather.uv_index} - Don't forget sunscreen!
                            </div>
                        )}

                        <button
                            onClick={() => setShowWeatherPopup(false)}
                            className="w-full mt-4 py-3 bg-coral text-white rounded-xl font-medium"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Create Poll Modal */}
            {showCreatePoll && (
                <CreatePollForm
                    tripId={tripId}
                    onClose={() => setShowCreatePoll(false)}
                    onCreated={() => {
                        // Poll will appear via real-time subscription
                    }}
                />
            )}
        </div>
    );
}

// Trip Hero Header with Destination Theme
interface TripHeroHeaderProps {
    trip: Trip;
    showMenu: boolean;
    setShowMenu: (show: boolean) => void;
    handleArchive: () => void;
    setShowDeleteConfirm: (show: boolean) => void;
}

function TripHeroHeader({ trip, showMenu, setShowMenu, handleArchive, setShowDeleteConfirm }: TripHeroHeaderProps) {
    const { theme, isLoading, regenerate } = useDestinationTheme();

    return (
        <div
            className="relative rounded-2xl overflow-hidden mb-6 p-6"
            style={{
                background: theme
                    ? `linear-gradient(135deg, ${theme.colors.primary}20 0%, ${theme.colors.secondary}20 100%)`
                    : 'linear-gradient(135deg, #F0716720 0%, #00AFB920 100%)'
            }}
        >
            {/* Background gradient overlay */}
            <div
                className="absolute inset-0 opacity-10"
                style={{
                    background: theme
                        ? `radial-gradient(circle at top right, ${theme.colors.primary}, transparent 70%)`
                        : 'radial-gradient(circle at top right, #F07167, transparent 70%)'
                }}
            />

            <div className="relative flex justify-between items-start">
                <div className="flex items-center gap-4">
                    {/* Destination Motif */}
                    {theme?.motif && (
                        <div className="text-5xl drop-shadow-lg" title={theme.inspiration}>
                            {theme.motif}
                        </div>
                    )}

                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{trip.name}</h1>
                        <p className="text-sm text-gray-600">📍 {trip.location}</p>
                        {theme?.inspiration && (
                            <p className="text-xs text-gray-500 mt-1 max-w-md">
                                {theme.inspiration}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Regenerate Theme Button */}
                    {theme && (
                        <button
                            onClick={regenerate}
                            disabled={isLoading}
                            className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                            title="Regenerate theme"
                        >
                            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                        </button>
                    )}

                    {/* Menu */}
                    <div className="relative">
                        <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-white/50 rounded-lg">
                            <MoreVertical size={20} />
                        </button>
                        {showMenu && (
                            <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border z-10">
                                <button onClick={handleArchive} className="w-full px-4 py-3 text-left flex items-center gap-2 hover:bg-gray-50">
                                    <Archive size={16} /> Archive Trip
                                </button>
                                <button
                                    onClick={() => { setShowMenu(false); setShowDeleteConfirm(true); }}
                                    className="w-full px-4 py-3 text-left flex items-center gap-2 hover:bg-red-50 text-red-600 border-t"
                                >
                                    <Trash2 size={16} /> Delete Trip
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Loading indicator for theme generation */}
            {isLoading && !theme && (
                <div className="absolute bottom-2 right-2 text-xs text-gray-500 flex items-center gap-1">
                    <RefreshCw size={12} className="animate-spin" />
                    Generating theme...
                </div>
            )}
        </div>
    );
}
