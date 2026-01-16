'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, addDoc, doc, updateDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Button, Card, CardHeader, CardContent } from '@/components/ui';

export default function CreateFamilyPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [familyName, setFamilyName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !familyName.trim()) return;

        setLoading(true);
        try {
            // Generate simple 6-char invite code
            const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

            // 1. Create Family Doc
            const familyRef = await addDoc(collection(db, 'families'), {
                name: familyName,
                inviteCode,
                createdAt: serverTimestamp(),
                members: [user.uid],
                admins: [user.uid]
            });

            // 2. Update User Doc with familyId
            // Note: We use setDoc with merge because the user doc might not exist if they just registered via Auth only
            // but usually we create it on registration. Safest is setDoc/merge.
            await setDoc(doc(db, 'users', user.uid), {
                familyId: familyRef.id
            }, { merge: true });

            // 3. Redirect to dashboard
            router.push('/dashboard');
        } catch (error) {
            console.error("Error creating family:", error);
            alert("Failed to create family.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <Card className="max-w-md w-full">
                <CardHeader>
                    <h1 className="text-2xl font-bold text-center">Create New Family</h1>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleCreate} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Family Name</label>
                            <input
                                type="text"
                                name="familyName" // matches test
                                className="input w-full"
                                placeholder="e.g. The Smiths"
                                value={familyName}
                                onChange={(e) => setFamilyName(e.target.value)}
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full btn-primary" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Family'}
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
