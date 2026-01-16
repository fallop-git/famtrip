'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/types/trip';
import { Activity } from '@/types/activity';
import { getForecast, ForecastDay } from '@/services/weatherService';
import { Sun, Cloud, CloudRain, CloudSun, Snowflake, ChevronLeft, ChevronRight, Utensils, CheckSquare, Plane, Droplets, Wind, Thermometer, Sunrise, Sunset } from 'lucide-react';

const WeatherIcon = ({ condition, size = 24 }: { condition: string; size?: number }) => {
    switch (condition) {
        case 'sunny': return <Sun size={size} className="text-yellow-500" />;
        case 'cloudy': return <Cloud size={size} className="text-gray-400" />;
        case 'rainy': return <CloudRain size={size} className="text-blue-400" />;
        case 'partly_cloudy': return <CloudSun size={size} className="text-yellow-400" />;
        case 'snowy': return <Snowflake size={size} className="text-blue-200" />;
        default: return <Sun size={size} className="text-yellow-500" />;
    }
};

export default function DayViewPage() {
    const { user } = useAuth();
    const router = useRouter();
    const params = useParams<{ tripId: string; date: string }>();
    const { tripId, date } = params;

    const [trip, setTrip] = useState<Trip | null>(null);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState<Date>(new Date(date));
    const [dayWeather, setDayWeather] = useState<ForecastDay | null>(null);

    // Mock data for other sections
    const meals = [
        { type: 'Breakfast', time: '8am', name: 'Hotel Buffet' },
        { type: 'Lunch', time: '1pm', name: 'Beach Cafe' },
        { type: 'Dinner', time: '7pm', name: 'Dad cooking BBQ' }
    ];
    const chores = [
        { name: 'Dishes', assignee: 'Tom', done: true },
        { name: 'Pack bags', assignee: 'Sarah', done: false }
    ];
    const flights: { flight: string; time: string }[] = [];

    useEffect(() => {
        if (!user || !tripId) return;

        async function fetchData() {
            try {
                const tripDoc = await getDoc(doc(db, 'trips', tripId));
                if (tripDoc.exists()) {
                    const tripData = { id: tripDoc.id, ...tripDoc.data() } as Trip;
                    setTrip(tripData);

                    // Fetch weather for this day
                    if (tripData.location) {
                        const forecast = await getForecast(tripData.location, 16);
                        const dateStr = currentDate.toISOString().split('T')[0];
                        const todayForecast = forecast.find(f => f.date === dateStr);
                        setDayWeather(todayForecast || null);
                    }
                }

                const q = query(collection(db, 'activities'), where('tripId', '==', tripId));
                const actSnaps = await getDocs(q);
                const actList = actSnaps.docs.map(d => ({ id: d.id, ...d.data() } as Activity));
                setActivities(actList);
            } catch (error) {
                console.error('Error loading day data:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [user, tripId, currentDate]);

    const dayActivities = activities.filter(a => {
        const actDate = new Date(a.startTime);
        return actDate.toDateString() === currentDate.toDateString();
    });

    const navigateDay = (direction: number) => {
        const newDate = new Date(currentDate);
        newDate.setDate(newDate.getDate() + direction);
        setCurrentDate(newDate);
        router.replace(`/trip/${tripId}/day/${newDate.toISOString().split('T')[0]}`);
    };

    // Get tomorrow's preview
    const tomorrow = new Date(currentDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowActivities = activities.filter(a => {
        const actDate = new Date(a.startTime);
        return actDate.toDateString() === tomorrow.toDateString();
    });

    if (loading) return <div className="p-8 text-center">Loading...</div>;

    return (
        <div className="bg-coral min-h-screen">
            {/* Header with Weather Summary */}
            <div className="p-4 text-white">
                <div className="flex justify-between items-center mb-2">
                    <button onClick={() => router.push(`/trip/${tripId}`)} className="text-white/80">
                        ← Back to Overview
                    </button>
                    {dayWeather && (
                        <div className="flex items-center gap-2">
                            <WeatherIcon condition={dayWeather.condition} size={24} />
                            <span className="font-medium">{dayWeather.maxtemp_c}°</span>
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <button onClick={() => navigateDay(-1)} className="p-2">
                        <ChevronLeft size={24} />
                    </button>
                    <div className="text-center">
                        <h1 className="text-2xl font-bold">
                            {currentDate.toLocaleDateString('en-NZ', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </h1>
                        {currentDate.toDateString() === new Date().toDateString() && (
                            <span className="text-sm bg-white/20 px-2 py-0.5 rounded">Today</span>
                        )}
                    </div>
                    <button onClick={() => navigateDay(1)} className="p-2">
                        <ChevronRight size={24} />
                    </button>
                </div>
            </div>

            {/* Detailed Weather Card */}
            {dayWeather && (
                <div className="mx-4 mb-4 bg-white/10 backdrop-blur rounded-2xl p-4 text-white">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <WeatherIcon condition={dayWeather.condition} size={40} />
                            <div>
                                <p className="text-2xl font-bold">{dayWeather.maxtemp_c}° / {dayWeather.mintemp_c}°</p>
                                <p className="text-sm text-white/80">{dayWeather.description}</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center text-sm">
                        <div className="bg-white/10 rounded-lg p-2">
                            <Droplets size={16} className="mx-auto mb-1" />
                            <p className="font-medium">{dayWeather.precipitation_mm || 0}mm</p>
                            <p className="text-xs text-white/70">{dayWeather.precipitation_probability || 0}%</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-2">
                            <Wind size={16} className="mx-auto mb-1" />
                            <p className="font-medium">{dayWeather.wind_max_kph || 0}</p>
                            <p className="text-xs text-white/70">km/h</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-2">
                            <Sunrise size={16} className="mx-auto mb-1" />
                            <p className="font-medium">{dayWeather.sunrise || '--'}</p>
                            <p className="text-xs text-white/70">Rise</p>
                        </div>
                        <div className="bg-white/10 rounded-lg p-2">
                            <Sunset size={16} className="mx-auto mb-1" />
                            <p className="font-medium">{dayWeather.sunset || '--'}</p>
                            <p className="text-xs text-white/70">Set</p>
                        </div>
                    </div>

                    {dayWeather.uv_index !== undefined && dayWeather.uv_index >= 6 && (
                        <div className="mt-3 bg-orange-500/30 rounded-lg p-2 text-center text-sm">
                            ⚠️ High UV Index: {dayWeather.uv_index} - Wear sunscreen!
                        </div>
                    )}
                </div>
            )}

            {/* 2x2 Grid - Matches Mockup */}
            <div className="p-4 grid grid-cols-2 gap-4">
                {/* Activities Card */}
                <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <h3 className="text-coral font-semibold flex items-center gap-2 mb-3">
                        <span>🏖️</span> ACTIVITIES
                    </h3>
                    {dayActivities.length === 0 ? (
                        <p className="text-gray-400 text-sm">No activities</p>
                    ) : (
                        <div className="space-y-2">
                            {dayActivities.slice(0, 3).map(a => (
                                <div key={a.id} className="text-sm">
                                    <p className="font-medium">{a.name}</p>
                                    <p className="text-gray-500 flex items-center gap-1">
                                        ⏰ {new Date(a.startTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                                    </p>
                                </div>
                            ))}
                            {dayActivities.length > 3 && (
                                <p className="text-xs text-coral">+{dayActivities.length - 3} more</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Meals Card */}
                <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <h3 className="text-coral font-semibold flex items-center gap-2 mb-3">
                        <Utensils size={16} /> MEALS
                    </h3>
                    <div className="space-y-1 text-sm">
                        {meals.map(m => (
                            <div key={m.type} className="flex items-center gap-2">
                                <span className="font-medium">{m.type[0]}</span>
                                <span className="text-gray-500">{m.time}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Chores Card */}
                <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <h3 className="text-coral font-semibold flex items-center gap-2 mb-3">
                        <CheckSquare size={16} /> CHORES
                    </h3>
                    {chores.length === 0 ? (
                        <p className="text-gray-400 text-sm">No chores</p>
                    ) : (
                        <div className="space-y-2 text-sm">
                            {chores.map(c => (
                                <div key={c.name} className="flex items-center gap-2">
                                    <span>{c.name}</span>
                                    <span className="text-gray-400">- {c.assignee}</span>
                                    {c.done && <span className="text-green-500">✓</span>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Flights Card */}
                <div className="bg-white rounded-2xl p-4 shadow-sm">
                    <h3 className="text-coral font-semibold flex items-center gap-2 mb-3">
                        <Plane size={16} /> FLIGHTS
                    </h3>
                    {flights.length === 0 ? (
                        <p className="text-gray-400 text-sm">No flights</p>
                    ) : (
                        <div className="space-y-2 text-sm">
                            {flights.map(f => (
                                <div key={f.flight}>
                                    <p className="font-medium">{f.flight}</p>
                                    <p className="text-gray-500">{f.time}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Tomorrow Preview */}
            <div className="mx-4 mt-4 bg-teal rounded-2xl p-4 text-white">
                <h3 className="font-semibold mb-1">Tomorrow preview</h3>
                <p className="text-sm text-white/80">
                    {tomorrow.toLocaleDateString('en-NZ', { weekday: 'short', month: 'short', day: 'numeric' })} -
                    {tomorrowActivities.length} Activities, 2 Chores
                </p>
            </div>

            {/* Add Activity FAB - goes to Discover with day pre-selected */}
            <button
                onClick={() => router.push(`/discover?day=${currentDate.toISOString().split('T')[0]}`)}
                className="fixed bottom-24 right-6 w-14 h-14 bg-coral text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-orange-600"
            >
                +
            </button>
        </div>
    );
}
