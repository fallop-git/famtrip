'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp, query, where, getDocs, updateDoc, arrayUnion, doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Users, Plus, UserPlus } from 'lucide-react';

export default function OnboardingFamilyPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose');
    const [familyName, setFamilyName] = useState('');
    const [inviteCode, setInviteCode] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const generateInviteCode = () => {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    };

    const handleCreateFamily = async () => {
        if (!user || !familyName.trim()) return;

        setSaving(true);
        setError('');
        try {
            const inviteCode = generateInviteCode();
            const familyRef = await addDoc(collection(db, 'families'), {
                name: familyName.trim(),
                members: [user.uid],
                admins: [user.uid],
                inviteCode,
                createdAt: serverTimestamp(),
                createdBy: user.uid
            });

            // IMPORTANT: Update user document with familyId so useFamily hook finds it
            await setDoc(doc(db, 'users', user.uid), { familyId: familyRef.id }, { merge: true });

            router.push('/onboarding/trip');
        } catch (err) {
            console.error('Error creating family:', err);
            setError('Failed to create family');
        } finally {
            setSaving(false);
        }
    };

    const handleJoinFamily = async () => {
        if (!user || !inviteCode.trim()) return;

        setSaving(true);
        setError('');
        try {
            // Find family by invite code
            const q = query(collection(db, 'families'), where('inviteCode', '==', inviteCode.trim().toUpperCase()));
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                setError('Invalid invite code');
                setSaving(false);
                return;
            }

            const familyDoc = snapshot.docs[0];
            await updateDoc(doc(db, 'families', familyDoc.id), {
                members: arrayUnion(user.uid)
            });

            // IMPORTANT: Update user document with familyId so useFamily hook finds it
            await setDoc(doc(db, 'users', user.uid), { familyId: familyDoc.id }, { merge: true });

            router.push('/onboarding/trip');
        } catch (err) {
            console.error('Error joining family:', err);
            setError('Failed to join family');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-teal/10 to-white flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-md">
                {/* Progress */}
                <div className="flex gap-2 mb-8 justify-center">
                    <div className="w-12 h-1 bg-coral rounded-full" />
                    <div className="w-12 h-1 bg-coral rounded-full" />
                    <div className="w-12 h-1 bg-gray-200 rounded-full" />
                </div>

                <h1 className="text-3xl font-bold text-center mb-2">Your Family</h1>
                <p className="text-gray-500 text-center mb-8">Create or join a family to plan trips together</p>

                {mode === 'choose' && (
                    <div className="space-y-4">
                        <button
                            onClick={() => setMode('create')}
                            className="w-full bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow text-left flex items-center gap-4"
                        >
                            <div className="w-14 h-14 bg-coral/10 rounded-full flex items-center justify-center">
                                <Plus size={28} className="text-coral" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg">Create a Family</h3>
                                <p className="text-sm text-gray-500">Start a new family and invite others</p>
                            </div>
                        </button>

                        <button
                            onClick={() => setMode('join')}
                            className="w-full bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow text-left flex items-center gap-4"
                        >
                            <div className="w-14 h-14 bg-teal/10 rounded-full flex items-center justify-center">
                                <UserPlus size={28} className="text-teal" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg">Join a Family</h3>
                                <p className="text-sm text-gray-500">Enter an invite code to join</p>
                            </div>
                        </button>
                    </div>
                )}

                {mode === 'create' && (
                    <div className="bg-white rounded-2xl p-6 shadow-lg space-y-6">
                        <div className="flex items-center gap-3 mb-4">
                            <button onClick={() => setMode('choose')} className="text-gray-400 hover:text-gray-600">
                                ← Back
                            </button>
                        </div>

                        <div className="w-16 h-16 bg-coral/10 rounded-full flex items-center justify-center mx-auto">
                            <Users size={32} className="text-coral" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Family Name
                            </label>
                            <input
                                type="text"
                                value={familyName}
                                onChange={(e) => setFamilyName(e.target.value)}
                                placeholder="e.g., The Smiths"
                                className="w-full p-4 border-2 rounded-xl focus:border-coral focus:ring-2 focus:ring-coral/20 outline-none"
                            />
                        </div>

                        {error && <p className="text-red-500 text-sm">{error}</p>}

                        <button
                            onClick={handleCreateFamily}
                            disabled={!familyName.trim() || saving}
                            className="w-full py-4 bg-coral text-white rounded-xl font-semibold disabled:opacity-50"
                        >
                            {saving ? 'Creating...' : 'Create Family →'}
                        </button>
                    </div>
                )}

                {mode === 'join' && (
                    <div className="bg-white rounded-2xl p-6 shadow-lg space-y-6">
                        <div className="flex items-center gap-3 mb-4">
                            <button onClick={() => setMode('choose')} className="text-gray-400 hover:text-gray-600">
                                ← Back
                            </button>
                        </div>

                        <div className="w-16 h-16 bg-teal/10 rounded-full flex items-center justify-center mx-auto">
                            <UserPlus size={32} className="text-teal" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Invite Code
                            </label>
                            <input
                                type="text"
                                value={inviteCode}
                                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                                placeholder="e.g., ABC123"
                                className="w-full p-4 border-2 rounded-xl focus:border-teal focus:ring-2 focus:ring-teal/20 outline-none text-center text-2xl tracking-widest"
                                maxLength={6}
                            />
                        </div>

                        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                        <button
                            onClick={handleJoinFamily}
                            disabled={inviteCode.length < 6 || saving}
                            className="w-full py-4 bg-teal text-white rounded-xl font-semibold disabled:opacity-50"
                        >
                            {saving ? 'Joining...' : 'Join Family →'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
