'use client';

import { useState, useEffect } from 'react';
import { Activity } from '@/types/activity';
import { useAuth } from '@/contexts/AuthContext';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ThumbsUp, Calendar, Sparkles, MapPin } from 'lucide-react';

interface IdeaCardProps {
    idea: Activity;
    onSchedule?: (idea: Activity) => void;
    showScheduleButton?: boolean;
    familyMemberCount?: number;
}

export function IdeaCard({ idea, onSchedule, showScheduleButton = true, familyMemberCount = 4 }: IdeaCardProps) {
    const { user } = useAuth();
    const [voting, setVoting] = useState(false);

    const votes = idea.votes || [];
    const hasVoted = user ? votes.includes(user.uid) : false;
    const voteCount = votes.length;
    const votePercentage = familyMemberCount > 0 ? Math.round((voteCount / familyMemberCount) * 100) : 0;

    const handleVote = async () => {
        if (!user || voting) return;
        setVoting(true);

        try {
            const activityRef = doc(db, 'activities', idea.id);
            await updateDoc(activityRef, {
                votes: hasVoted ? arrayRemove(user.uid) : arrayUnion(user.uid)
            });
        } catch (error) {
            console.error('Error voting:', error);
        } finally {
            setVoting(false);
        }
    };

    const getCategoryEmoji = (category: string) => {
        switch (category) {
            case 'food': return '🍽️';
            case 'adventure': return '🏄';
            case 'relax': return '🏖️';
            case 'culture': return '🏛️';
            default: return '✨';
        }
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
            {/* Image */}
            {idea.imageUrl && (
                <div className="h-32 bg-gray-100 overflow-hidden">
                    <img
                        src={idea.imageUrl}
                        alt={idea.name}
                        className="w-full h-full object-cover"
                    />
                </div>
            )}

            {/* Content */}
            <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                    <div>
                        <span className="text-lg mr-2">{getCategoryEmoji(idea.category)}</span>
                        <h3 className="inline font-semibold text-gray-900">{idea.name}</h3>
                    </div>
                </div>

                {idea.location && (
                    <p className="text-sm text-gray-500 flex items-center gap-1 mb-2">
                        <MapPin size={14} /> {idea.location}
                    </p>
                )}

                {idea.description && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{idea.description}</p>
                )}

                {/* Vote Progress Bar */}
                <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>{voteCount} vote{voteCount !== 1 ? 's' : ''}</span>
                        <span>{votePercentage}% of family</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-coral to-orange-400 transition-all duration-300"
                            style={{ width: `${votePercentage}%` }}
                        />
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                    <button
                        onClick={handleVote}
                        disabled={voting}
                        className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${hasVoted
                                ? 'bg-coral text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-coral/10 hover:text-coral'
                            }`}
                    >
                        <ThumbsUp size={16} className={hasVoted ? 'fill-current' : ''} />
                        {hasVoted ? 'Voted!' : 'Vote'}
                    </button>

                    {showScheduleButton && (
                        <button
                            onClick={() => onSchedule?.(idea)}
                            className="flex-1 py-2 px-3 rounded-lg font-medium text-sm bg-teal/10 text-teal hover:bg-teal hover:text-white transition-colors flex items-center justify-center gap-2"
                        >
                            <Calendar size={16} />
                            Schedule
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

interface IdeasSectionProps {
    ideas: Activity[];
    onScheduleIdea?: (idea: Activity) => void;
    familyMemberCount?: number;
}

export function IdeasSection({ ideas, onScheduleIdea, familyMemberCount = 4 }: IdeasSectionProps) {
    const sortedIdeas = [...ideas].sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0));

    if (ideas.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-6 text-center border-2 border-dashed border-gray-200">
                <Sparkles size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-gray-500 mb-1">No ideas yet</p>
                <p className="text-sm text-gray-400">Add activities from Discover as ideas to vote on!</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedIdeas.map(idea => (
                <IdeaCard
                    key={idea.id}
                    idea={idea}
                    onSchedule={onScheduleIdea}
                    familyMemberCount={familyMemberCount}
                />
            ))}
        </div>
    );
}
