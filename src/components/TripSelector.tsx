'use client';

import { useTrip } from '@/contexts/TripContext';
import { useRouter } from 'next/navigation';
import { ChevronDown, MapPin, Calendar, Plus } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export function TripSelector() {
    const { activeTrip, trips, loading, setActiveTrip } = useTrip();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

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

    if (loading) {
        return (
            <div className="px-4 py-2 bg-gray-100 rounded-lg animate-pulse">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
            </div>
        );
    }

    if (trips.length === 0) {
        return (
            <button
                onClick={() => router.push('/trip/new')}
                className="flex items-center gap-2 px-4 py-2 bg-coral text-white rounded-lg font-medium hover:bg-orange-600 transition-colors"
            >
                <Plus size={18} />
                Create Trip
            </button>
        );
    }

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:border-coral transition-colors min-w-[200px]"
            >
                {activeTrip ? (
                    <>
                        <MapPin size={16} className="text-coral flex-shrink-0" />
                        <div className="text-left flex-grow min-w-0">
                            <div className="font-medium text-gray-900 truncate">{activeTrip.name}</div>
                            <div className="text-xs text-gray-500 truncate">
                                {activeTrip.location} • {new Date(activeTrip.startDate).toLocaleDateString('en-NZ', { month: 'short', day: 'numeric' })}
                            </div>
                        </div>
                        <ChevronDown size={16} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </>
                ) : (
                    <span className="text-gray-500">Select a trip</span>
                )}
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
                    {trips.map(trip => (
                        <button
                            key={trip.id}
                            onClick={() => {
                                setActiveTrip(trip);
                                setIsOpen(false);
                            }}
                            className={`w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 border-b last:border-b-0
                                ${activeTrip?.id === trip.id ? 'bg-coral/5' : ''}`}
                        >
                            <MapPin size={16} className={activeTrip?.id === trip.id ? 'text-coral' : 'text-gray-400'} />
                            <div className="flex-grow min-w-0">
                                <div className="font-medium text-gray-900 truncate">{trip.name}</div>
                                <div className="text-xs text-gray-500 flex items-center gap-2">
                                    <span>{trip.location}</span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                        <Calendar size={10} />
                                        {new Date(trip.startDate).toLocaleDateString('en-NZ', { month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                            </div>
                            {activeTrip?.id === trip.id && (
                                <span className="text-xs bg-coral text-white px-2 py-0.5 rounded">Active</span>
                            )}
                        </button>
                    ))}

                    <button
                        onClick={() => {
                            router.push('/trip/new');
                            setIsOpen(false);
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-coral font-medium border-t"
                    >
                        <Plus size={16} />
                        Create New Trip
                    </button>
                </div>
            )}
        </div>
    );
}
