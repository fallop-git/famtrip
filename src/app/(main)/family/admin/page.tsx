'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useFamily } from '@/hooks/useFamily';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc, arrayRemove, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/types/family';

export default function FamilyAdminPage() {
    const { user } = useAuth();
    const { family, loading: familyLoading } = useFamily();
    const router = useRouter();
    const [members, setMembers] = useState<UserProfile[]>([]);
    const [loadingMembers, setLoadingMembers] = useState(false);

    // Preferences State
    const [kidFriendly, setKidFriendly] = useState(false);
    const [budget, setBudget] = useState('moderate');
    const [savingPrefs, setSavingPrefs] = useState(false);

    // 1. Check Access
    useEffect(() => {
        if (!familyLoading && family && user) {
            if (!family.admins.includes(user.uid)) {
                router.push('/dashboard');
            } else {
                // Load Prefs
                if (family.preferences) {
                    setKidFriendly(family.preferences.kidFriendly);
                    setBudget(family.preferences.budget);
                }
            }
        } else if (!familyLoading && !family) {
            router.push('/dashboard');
        }
    }, [family, familyLoading, user, router]);

    // 2. Fetch Member Details
    useEffect(() => {
        async function fetchMembers() {
            if (!family?.members) return;
            setLoadingMembers(true);
            try {
                const promises = family.members.map(uid => getDoc(doc(db, 'users', uid)));
                const snapshots = await Promise.all(promises);
                const profiles = snapshots.map(snap => ({ uid: snap.id, ...snap.data() } as UserProfile));
                setMembers(profiles);
            } catch (err) {
                console.error("Error fetching members:", err);
            } finally {
                setLoadingMembers(false);
            }
        }

        if (family) {
            fetchMembers();
        }
    }, [family]);

    // 3. Handlers
    const handleRemoveMember = async (targetUid: string) => {
        if (!confirm('Are you sure you want to remove this member?')) return;
        if (!family) return;

        try {
            await updateDoc(doc(db, 'families', family.id), {
                members: arrayRemove(targetUid),
                admins: arrayRemove(targetUid)
            });
            await setDoc(doc(db, 'users', targetUid), {
                familyId: null
            }, { merge: true });
            setMembers(prev => prev.filter(m => m.uid !== targetUid));
        } catch (err) {
            console.error("Failed to remove member:", err);
            alert("Failed to remove member.");
        }
    };

    const handleSavePreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!family) return;
        setSavingPrefs(true);
        try {
            await updateDoc(doc(db, 'families', family.id), {
                preferences: {
                    kidFriendly,
                    budget
                }
            });
            alert("Preferences saved!");
        } catch (err) {
            console.error("Error saving preferences:", err);
            alert("Failed to save preferences.");
        } finally {
            setSavingPrefs(false);
        }
    };

    if (familyLoading || loadingMembers) return <div className="p-8">Loading...</div>;
    if (!family || !user) return null;

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto">
                <header className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Manage Family</h1>
                        <p className="text-gray-600">{family.name}</p>
                    </div>
                    <button onClick={() => router.push('/dashboard')} className="text-sm text-gray-500 hover:text-gray-900">
                        &larr; Back to Dashboard
                    </button>
                </header>

                {/* Member List */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
                    <div className="p-6 border-b">
                        <h2 className="font-semibold text-lg">Family Members ({members.length})</h2>
                    </div>

                    <div className="divide-y">
                        {members.map(member => (
                            <div key={member.uid} className="p-4 flex items-center justify-between hover:bg-gray-50">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-coral text-white flex items-center justify-center font-bold">
                                        {member.displayName?.[0] || member.email?.[0] || '?'}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {member.displayName || 'No Name'}
                                            {member.uid === user.uid && <span className="text-xs ml-2 bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">You</span>}
                                            {family.admins.includes(member.uid) && <span className="text-xs ml-2 bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">Admin</span>}
                                        </p>
                                        <p className="text-sm text-gray-500">{member.email}</p>
                                    </div>
                                </div>

                                {member.uid !== user.uid && (
                                    <button
                                        onClick={() => handleRemoveMember(member.uid)}
                                        className="text-red-600 hover:text-red-700 text-sm font-medium px-3 py-1 border border-transparent hover:border-red-200 rounded"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Family Preferences */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
                    <h2 className="font-semibold text-lg mb-4 text-gray-900">Family Preferences</h2>
                    <form onSubmit={handleSavePreferences} className="space-y-4 max-w-md">
                        <div className="flex items-center gap-2">
                            <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={kidFriendly}
                                    onChange={(e) => setKidFriendly(e.target.checked)}
                                    className="h-4 w-4 text-coral rounded border-gray-300 focus:ring-coral"
                                />
                                <span className="text-gray-700">Kid Friendly Activities</span>
                            </label>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Budget Preference</label>
                            <select
                                name="budget"
                                value={budget}
                                onChange={(e) => setBudget(e.target.value)}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-coral focus:ring-coral sm:text-sm p-2 border"
                            >
                                <option value="low">Low Budget ($)</option>
                                <option value="moderate">Moderate ($$)</option>
                                <option value="high">High ($$$)</option>
                                <option value="luxury">Luxury ($$$$)</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={savingPrefs}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                            {savingPrefs ? 'Saving...' : 'Save Preferences'}
                        </button>
                    </form>
                </div>

                {/* Invite Code */}
                <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
                    <h2 className="font-semibold text-lg mb-4 text-gray-900">Invite Members</h2>
                    <div className="bg-teal-50 p-4 rounded-lg flex items-center justify-between border border-teal-100">
                        <div>
                            <p className="text-sm text-teal-800 mb-1">Share this code with your family:</p>
                            <code data-testid="invite-code" className="text-2xl font-mono font-bold text-teal-900">{family.inviteCode}</code>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
