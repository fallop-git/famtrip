'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, setDoc } from 'firebase/firestore';
import { Button, Card, CardHeader, CardContent } from '@/components/ui';

export default function JoinFamilyPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [inviteCode, setInviteCode] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!user || !inviteCode.trim()) return;

        setLoading(true);
        try {
            // 1. Find family by invite code
            const q = query(collection(db, 'families'), where('inviteCode', '==', inviteCode.trim().toUpperCase()));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                setError('Invalid invite code. Please check and try again.');
                setLoading(false);
                return;
            }

            const familyDoc = querySnapshot.docs[0];
            const familyId = familyDoc.id;

            // 2. Add user to family members array
            await updateDoc(doc(db, 'families', familyId), {
                members: arrayUnion(user.uid)
            });

            // 3. Update User Doc with familyId
            await setDoc(doc(db, 'users', user.uid), {
                familyId: familyId
            }, { merge: true });

            // 4. Redirect
            router.push('/dashboard');
        } catch (err) {
            console.error("Error joining family:", err);
            setError('Failed to join family. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <Card className="max-w-md w-full">
                <CardHeader>
                    <h1 className="text-2xl font-bold text-center">Join Existing Family</h1>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleJoin} className="space-y-6">
                        {error && <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded">{error}</div>}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Invite Code</label>
                            <input
                                type="text"
                                name="inviteCode" // matches test
                                className="input w-full uppercase"
                                placeholder="e.g. A1B2C3"
                                value={inviteCode}
                                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full btn-primary" disabled={loading}>
                            {loading ? 'Joining...' : 'Join Family'}
                        </Button>
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="w-full text-sm text-gray-500 hover:text-gray-700"
                        >
                            Cancel
                        </button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
