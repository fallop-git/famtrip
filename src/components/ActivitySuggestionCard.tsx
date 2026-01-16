'use client';

import { Star, ExternalLink } from 'lucide-react';

export interface ActivitySuggestion {
    id: string;
    name: string;
    category: 'outdoor' | 'indoor' | 'food' | 'culture' | 'adventure';
    rating: number;
    imageUrl: string;
    externalUrl?: string;
    bookingUrl?: string;
    weatherNote?: string;
    familyFriendly: boolean;
    description?: string;
}

interface ActivitySuggestionCardProps {
    activity: ActivitySuggestion;
    onAddToItinerary: (activity: ActivitySuggestion) => void;
}

export function ActivitySuggestionCard({ activity, onAddToItinerary }: ActivitySuggestionCardProps) {
    return (
        <div
            data-testid="activity-card"
            className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100"
        >
            <div className="flex gap-4 p-4">
                {/* Image */}
                <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                    <img
                        src={activity.imageUrl}
                        alt={activity.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/96?text=Activity';
                        }}
                    />
                </div>

                {/* Content */}
                <div className="flex-grow min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{activity.name}</h3>

                    {/* Rating */}
                    <div className="flex items-center gap-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                size={14}
                                className={i < Math.floor(activity.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
                            />
                        ))}
                        <span className="text-sm text-gray-600 ml-1">{activity.rating.toFixed(1)}</span>
                    </div>

                    {/* Category & Family Friendly */}
                    <div className="flex gap-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize
                            ${activity.category === 'outdoor' ? 'bg-green-100 text-green-700' :
                                activity.category === 'food' ? 'bg-orange-100 text-orange-700' :
                                    activity.category === 'culture' ? 'bg-purple-100 text-purple-700' :
                                        activity.category === 'adventure' ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-700'}`
                        }>
                            {activity.category}
                        </span>
                        {activity.familyFriendly && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-teal text-white">
                                👨‍👩‍👧‍👦 Family
                            </span>
                        )}
                    </div>

                    {/* External Links */}
                    {activity.externalUrl && (
                        <a
                            href={activity.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 mt-2"
                        >
                            Find out more <ExternalLink size={12} />
                        </a>
                    )}
                </div>
            </div>

            {/* Add to Itinerary Button */}
            <button
                onClick={() => onAddToItinerary(activity)}
                className="w-full py-3 bg-coral text-white font-medium hover:bg-orange-600 transition-colors"
            >
                Add to Itinerary
            </button>
        </div>
    );
}
