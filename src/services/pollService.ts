/**
 * Poll Service
 * Handles CRUD operations for polls and voting
 */

import { db } from '@/lib/firebase';
import {
    collection,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    getDocs,
    query,
    where,
    onSnapshot,
    Timestamp,
    Unsubscribe
} from 'firebase/firestore';
import { Poll, PollOption, CreatePollInput } from '@/types/poll';

const POLLS_COLLECTION = 'polls';

// Generate unique ID for poll options
function generateOptionId(): string {
    return `opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Create a new poll
export async function createPoll(
    input: CreatePollInput,
    userId: string
): Promise<string> {
    const pollData = {
        ...input,
        options: input.options.map(opt => ({
            ...opt,
            id: opt.id || generateOptionId(),
            votes: []
        })),
        createdBy: userId,
        createdAt: Timestamp.now(),
        status: 'open' as const
    };

    const docRef = await addDoc(collection(db, POLLS_COLLECTION), pollData);
    return docRef.id;
}

// Get all polls for a trip
export async function getPollsForTrip(tripId: string): Promise<Poll[]> {
    const q = query(
        collection(db, POLLS_COLLECTION),
        where('tripId', '==', tripId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Poll));
}

// Subscribe to polls for a trip (real-time)
export function subscribeToPollsForTrip(
    tripId: string,
    callback: (polls: Poll[]) => void
): Unsubscribe {
    const q = query(
        collection(db, POLLS_COLLECTION),
        where('tripId', '==', tripId)
    );

    return onSnapshot(q, (snapshot) => {
        const polls = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Poll));
        // Sort by created date, newest first
        polls.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);
        callback(polls);
    });
}

// Vote on a poll option (toggle)
export async function voteOnPoll(
    pollId: string,
    optionId: string,
    userId: string,
    currentPoll: Poll
): Promise<void> {
    const pollRef = doc(db, POLLS_COLLECTION, pollId);

    // Find the option and toggle vote
    const updatedOptions = currentPoll.options.map(opt => {
        if (opt.id === optionId) {
            // Toggle vote for this option
            const hasVoted = opt.votes.includes(userId);
            return {
                ...opt,
                votes: hasVoted
                    ? opt.votes.filter(uid => uid !== userId)
                    : [...opt.votes, userId]
            };
        } else {
            // Remove vote from other options (single choice)
            return {
                ...opt,
                votes: opt.votes.filter(uid => uid !== userId)
            };
        }
    });

    await updateDoc(pollRef, { options: updatedOptions });
}

// Close a poll and determine winner
export async function closePoll(pollId: string, poll: Poll): Promise<string | null> {
    const pollRef = doc(db, POLLS_COLLECTION, pollId);

    // Find option(s) with most votes
    let maxVotes = 0;
    let winners: PollOption[] = [];

    for (const option of poll.options) {
        if (option.votes.length > maxVotes) {
            maxVotes = option.votes.length;
            winners = [option];
        } else if (option.votes.length === maxVotes && maxVotes > 0) {
            winners.push(option);
        }
    }

    if (winners.length === 0) {
        // No votes cast
        await updateDoc(pollRef, { status: 'closed' });
        return null;
    }

    if (winners.length === 1) {
        // Clear winner
        await updateDoc(pollRef, {
            status: 'closed',
            winningOptionId: winners[0].id
        });
        return winners[0].id;
    }

    // Tied - mark as tied (UI will show spinner)
    await updateDoc(pollRef, { status: 'tied' });
    return null;
}

// Resolve tie with random winner
export async function resolveTie(pollId: string, winningOptionId: string): Promise<void> {
    const pollRef = doc(db, POLLS_COLLECTION, pollId);
    await updateDoc(pollRef, {
        status: 'closed',
        winningOptionId
    });
}

// Delete a poll
export async function deletePoll(pollId: string): Promise<void> {
    await deleteDoc(doc(db, POLLS_COLLECTION, pollId));
}

// Get vote counts summary
export function getVoteSummary(poll: Poll): {
    totalVotes: number;
    optionCounts: Record<string, number>;
    leadingOption: PollOption | null;
    isTied: boolean;
} {
    let totalVotes = 0;
    let maxVotes = 0;
    let leadingOption: PollOption | null = null;
    let isTied = false;
    const optionCounts: Record<string, number> = {};

    for (const option of poll.options) {
        const count = option.votes.length;
        optionCounts[option.id] = count;
        totalVotes += count;

        if (count > maxVotes) {
            maxVotes = count;
            leadingOption = option;
            isTied = false;
        } else if (count === maxVotes && count > 0) {
            isTied = true;
        }
    }

    return { totalVotes, optionCounts, leadingOption, isTied };
}
