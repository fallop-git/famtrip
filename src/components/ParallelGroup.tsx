'use client';

import { Activity } from '@/types/activity';
import { User } from 'lucide-react';
import { UserProfile } from '@/types/family'; // Import UserProfile

interface ParallelGroupProps {
    activities: Activity[];
    currentUserId: string;
    onJoin: (activityId: string) => void;
    onEdit: (activityId: string) => void;
    familyMembers?: UserProfile[]; // Add familyMembers prop
}

export function ParallelGroup({ activities, currentUserId, onJoin, onEdit, familyMembers = [] }: ParallelGroupProps) {
    if (activities.length === 0) return null;

    // Use the time of the first activity for the group label
    const timeLabel = new Date(activities[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
        <div className="flex gap-4 p-4 border-b border-gray-100 bg-gray-50/50">
            <div className="w-14 text-center pt-2">
                <div className="font-bold text-gray-900">{timeLabel}</div>
                <div className="text-[10px] text-gray-500 font-medium uppercase mt-1">Split</div>
            </div>

            <div className="flex-grow flex flex-col gap-2">
                <div className="flex items-center gap-2 mb-1">
                    <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full">
                        PARALLEL OPTIONS
                    </span>
                    <span className="text-xs text-gray-400">Choose your path</span>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2">
                    {activities.map(activity => {
                        const isJoined = activity.participants?.includes(currentUserId);

                        return (
                            <div
                                key={activity.id}
                                className={`flex-1 min-w-[200px] p-3 rounded-xl border-2 transition-all cursor-pointer
                                    ${isJoined
                                        ? 'border-purple-500 bg-purple-50'
                                        : 'border-white bg-white hover:border-purple-200'
                                    }`}
                                onClick={() => !isJoined && onJoin(activity.id)}
                            >
                                <h3 className="font-semibold text-gray-900 text-sm truncate">{activity.name}</h3>
                                <p className="text-xs text-gray-500 mb-3">{activity.location || 'No location'}</p>

                                <div className="flex justify-between items-end">
                                    <div className="flex -space-x-1">
                                        {(activity.participants || []).map((p, i) => {
                                            const member = familyMembers.find(m => m.uid === p);
                                            const initial = member?.displayName?.[0] || member?.email?.[0] || '?';
                                            return (
                                                <div
                                                    key={p}
                                                    title={member?.displayName || 'Unknown User'}
                                                    className="w-5 h-5 rounded-full bg-purple-200 flex items-center justify-center text-[8px] text-purple-800 border-2 border-white font-bold"
                                                >
                                                    {initial}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {isJoined ? (
                                        <span className="text-xs font-bold text-purple-600 flex items-center gap-1">
                                            <User size={12} /> Going
                                        </span>
                                    ) : (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onJoin(activity.id); }}
                                            aria-label={`Join ${activity.name}`}
                                            className="text-xs bg-white border border-gray-200 hover:border-purple-500 hover:text-purple-600 px-2 py-1 rounded-lg transition-colors"
                                        >
                                            Join
                                        </button>
                                    )}
                                </div>

                                {/* Hidden test marker for verification */}
                                <div data-testid={`participants-${activity.name}`} className="hidden">
                                    {(activity.participants || []).join(',')}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
