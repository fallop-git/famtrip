'use client';

import { useState, useRef, useEffect } from 'react';
import { useTrip } from '@/contexts/TripContext';
import { useRouter } from 'next/navigation';
import { ChevronDown, Settings, Plus, Check } from 'lucide-react';

export function TripDropdown() {
    const { activeTrip, trips, setActiveTrip, loading } = useTrip();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleTripSelect = (tripId: string) => {
        const trip = trips.find(t => t.id === tripId);
        if (trip) {
            setActiveTrip(trip);
            router.push(`/trip/${tripId}`);
        }
        setIsOpen(false);
    };

    const handleManageTrips = () => {
        setIsOpen(false);
        router.push('/trips');
    };

    const handleNewTrip = () => {
        setIsOpen(false);
        router.push('/trip/new');
    };

    if (loading) {
        return (
            <div className="h-10 w-40 bg-gray-100 rounded-lg animate-pulse" />
        );
    }

    // Filter to active/planning trips (treat undefined status as 'planning' for backwards compat)
    const activeTrips = trips.filter(t => !t.status || t.status === 'active' || t.status === 'planning');

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 hover:border-coral transition-colors min-w-[180px]"
            >
                <span className="text-lg">
                    {activeTrip?.name ? '🏖️' : '📋'}
                </span>
                <span className="font-medium text-gray-900 truncate flex-1 text-left">
                    {activeTrip?.name || 'Select Trip'}
                </span>
                <ChevronDown
                    size={18}
                    className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
                    {/* Trip List */}
                    <div className="max-h-60 overflow-y-auto">
                        {activeTrips.length === 0 ? (
                            <div className="p-4 text-center text-gray-500 text-sm">
                                No trips yet
                            </div>
                        ) : (
                            activeTrips.map(trip => (
                                <button
                                    key={trip.id}
                                    onClick={() => handleTripSelect(trip.id)}
                                    className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 transition-colors ${activeTrip?.id === trip.id ? 'bg-coral/5' : ''
                                        }`}
                                >
                                    <span className="text-lg">🏖️</span>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 truncate">{trip.name}</p>
                                        <p className="text-xs text-gray-500">{trip.location}</p>
                                    </div>
                                    {activeTrip?.id === trip.id && (
                                        <Check size={18} className="text-coral flex-shrink-0" />
                                    )}
                                </button>
                            ))
                        )}
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-100" />

                    {/* Actions */}
                    <div className="p-2">
                        <button
                            onClick={handleManageTrips}
                            className="w-full px-3 py-2 text-left text-sm text-gray-600 hover:bg-gray-50 rounded-lg flex items-center gap-2"
                        >
                            <Settings size={16} />
                            Manage Trips
                        </button>
                        <button
                            onClick={handleNewTrip}
                            className="w-full px-3 py-2 text-left text-sm text-coral font-medium hover:bg-coral/5 rounded-lg flex items-center gap-2"
                        >
                            <Plus size={16} />
                            New Trip
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
