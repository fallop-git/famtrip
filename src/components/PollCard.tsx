'use client';

import { useState } from 'react';
import { Poll, PollOption } from '@/types/poll';
import { UserProfile } from '@/types/family'; // Added import
import { voteOnPoll, closePoll, resolveTie, getVoteSummary } from '@/services/pollService';
import { useAuth } from '@/contexts/AuthContext';
import { Check, X, Crown, Loader2 } from 'lucide-react';

import { Spinner } from './voting/Spinner';

interface PollCardProps {
    poll: Poll;
    familyMembers?: UserProfile[]; // Updated type for familyMembers
    onPollClosed?: (winnerId: string | null) => void;
}

export function PollCard({ poll, familyMembers = [], onPollClosed }: PollCardProps) {
    const { user } = useAuth();
    const [voting, setVoting] = useState(false);
    const [closing, setClosing] = useState(false);
    const [showSpinner, setShowSpinner] = useState(false);

    const summary = getVoteSummary(poll);
    const isCreator = user?.uid === poll.createdBy;
    const isOpen = poll.status === 'open';
    const isTied = poll.status === 'tied';

    const handleVote = async (optionId: string) => {
        if (!user || !isOpen) return;
        setVoting(true);
        try {
            await voteOnPoll(poll.id, optionId, user.uid, poll);
        } catch (error) {
            console.error('Error voting:', error);
        } finally {
            setVoting(false);
        }
    };

    const handleClose = async () => {
        if (!isCreator) return;
        setClosing(true);
        try {
            const winnerId = await closePoll(poll.id, poll);
            onPollClosed?.(winnerId);
        } catch (error) {
            console.error('Error closing poll:', error);
        } finally {
            setClosing(false);
        }
    };

    const handleSpinnerComplete = async (winnerName: string) => {
        // Find option ID by name
        const winnerOption = poll.options.find(o => o.text === winnerName);
        if (!winnerOption) return;

        try {
            await resolveTie(poll.id, winnerOption.id);
            onPollClosed?.(winnerOption.id);
            setShowSpinner(false);
        } catch (error) {
            console.error('Error resolving tie:', error);
        }
    };

    const getUserVote = (): string | null => {
        if (!user) return null;
        for (const option of poll.options) {
            if (option.votes.includes(user.uid)) return option.id;
        }
        return null;
    };

    const userVote = getUserVote();
    const winningOption = poll.winningOptionId
        ? poll.options.find(o => o.id === poll.winningOptionId)
        : null;

    return (
        <div className={`bg-white rounded-2xl shadow-sm border overflow-hidden ${poll.status === 'closed' ? 'border-gray-200' : 'border-coral/30'
            }`}>
            {/* Header */}
            <div className={`p-4 ${poll.status === 'closed'
                ? 'bg-gray-50'
                : isTied
                    ? 'bg-amber-50'
                    : 'bg-coral/5'
                }`}>
                <div className="flex items-start justify-between">
                    <div>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${poll.status === 'closed'
                            ? 'bg-gray-200 text-gray-600'
                            : isTied
                                ? 'bg-amber-200 text-amber-700'
                                : 'bg-coral/20 text-coral'
                            }`}>
                            {poll.status === 'closed' ? '✓ Decided' : isTied ? '⚡ Tied!' : '🗳️ Vote'}
                        </span>
                        <h3 className="text-lg font-semibold mt-2">{poll.question}</h3>
                        <p className="text-sm text-gray-500">
                            {summary.totalVotes} vote{summary.totalVotes !== 1 ? 's' : ''}
                        </p>
                    </div>
                    {isCreator && isOpen && (
                        <button
                            onClick={handleClose}
                            disabled={closing}
                            className="text-sm text-gray-500 hover:text-coral"
                        >
                            {closing ? <Loader2 className="animate-spin" size={16} /> : 'Close'}
                        </button>
                    )}
                </div>
            </div>

            {/* Options */}
            <div className="p-4 space-y-3">
                {poll.options.map(option => {
                    const voteCount = option.votes.length;
                    const percentage = summary.totalVotes > 0
                        ? Math.round((voteCount / summary.totalVotes) * 100)
                        : 0;
                    const isUserVote = userVote === option.id;
                    const isWinner = poll.winningOptionId === option.id;

                    return (
                        <div key={option.id} className="relative">
                            <button
                                onClick={() => handleVote(option.id)}
                                disabled={!isOpen || voting}
                                className={`w-full text-left p-3 rounded-xl border-2 transition-all relative overflow-hidden ${isWinner
                                    ? 'border-green-500 bg-green-50'
                                    : isUserVote
                                        ? 'border-coral bg-coral/5'
                                        : 'border-gray-200 hover:border-coral/50'
                                    } ${!isOpen ? 'cursor-default' : 'cursor-pointer'}`}
                            >
                                {/* Progress bar background */}
                                <div
                                    className={`absolute inset-0 transition-all duration-500 ${isWinner ? 'bg-green-100' : 'bg-coral/10'
                                        }`}
                                    style={{ width: `${percentage}%` }}
                                />

                                {/* Content */}
                                <div className="relative flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        {isWinner && <Crown size={18} className="text-green-600" />}
                                        {isUserVote && !isWinner && <Check size={18} className="text-coral" />}
                                        <span className={`font-medium ${isWinner ? 'text-green-700' : ''}`}>
                                            {option.text}
                                        </span>
                                    </div>
                                    <span className={`text-sm font-semibold ${isWinner ? 'text-green-600' : 'text-gray-500'
                                        }`}>
                                        {percentage}%
                                    </span>
                                </div>

                                {/* Voter avatars */}
                                {option.votes.length > 0 && (
                                    <div className="relative flex items-center gap-1 mt-2">
                                        {option.votes.slice(0, 5).map((uid, i) => {
                                            const member = familyMembers.find(m => m.uid === uid);
                                            return (
                                                <div
                                                    key={uid}
                                                    className="w-6 h-6 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs overflow-hidden"
                                                    title={member?.displayName || 'Member'}
                                                >
                                                    {member?.photoURL ? (
                                                        <img src={member.photoURL} alt={member.displayName} className="w-full h-full object-cover" />
                                                    ) : (
                                                        member?.displayName?.[0] || '?'
                                                    )}
                                                </div>
                                            );
                                        })}
                                        {option.votes.length > 5 && (
                                            <span className="text-xs text-gray-400">+{option.votes.length - 5}</span>
                                        )}
                                    </div>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Tie-breaker */}
            {isTied && isCreator && (
                <div className="p-4 pt-0">
                    <button
                        onClick={() => setShowSpinner(true)}
                        className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
                    >
                        🎰 Spin to Break the Tie!
                    </button>
                </div>
            )}

            {/* Spinner Modal */}
            {showSpinner && (
                <Spinner
                    options={poll.options.filter(o => o.votes.length === Math.max(...poll.options.map(op => op.votes.length))).map(o => o.text)}
                    onClose={() => setShowSpinner(false)}
                    onComplete={(winnerName) => handleSpinnerComplete(winnerName)}
                />
            )}

            {/* Winner announcement */}
            {poll.status === 'closed' && winningOption && (
                <div className="p-4 pt-0">
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                        <p className="text-green-700 font-medium">
                            🎉 Winner: <span className="font-bold">{winningOption.text}</span>
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
