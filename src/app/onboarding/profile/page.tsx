'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { AvatarPicker } from '@/components/ui/AvatarPicker';

export default function OnboardingProfilePage() {
    const { user } = useAuth();
    const router = useRouter();
    const [displayName, setDisplayName] = useState(user?.displayName || '');
    const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
    const [saving, setSaving] = useState(false);

    const handleContinue = async () => {
        if (!user || !displayName.trim()) return;

        setSaving(true);
        try {
            await updateProfile(auth.currentUser!, {
                displayName: displayName.trim(),
                photoURL: photoURL || undefined
            });
            router.push('/onboarding/family');
        } catch (error) {
            console.error('Error updating profile:', error);
            alert('Failed to save profile');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-coral/10 to-white flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-md">
                {/* Progress */}
                <div className="flex gap-2 mb-8 justify-center">
                    <div className="w-12 h-1 bg-coral rounded-full" />
                    <div className="w-12 h-1 bg-gray-200 rounded-full" />
                    <div className="w-12 h-1 bg-gray-200 rounded-full" />
                </div>

                <h1 className="text-3xl font-bold text-center mb-2">Welcome to FamTrip!</h1>
                <p className="text-gray-500 text-center mb-8">Let&apos;s set up your profile</p>

                <div className="bg-white rounded-2xl p-6 shadow-lg space-y-6">
                    {/* Avatar */}
                    <div className="flex justify-center">
                        <AvatarPicker
                            currentAvatar={photoURL}
                            onAvatarSelect={(url: string) => setPhotoURL(url)}
                            userId={user?.uid || ''}
                        />
                    </div>

                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Your Name
                        </label>
                        <input
                            type="text"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="What should we call you?"
                            className="w-full p-4 border-2 rounded-xl focus:border-coral focus:ring-2 focus:ring-coral/20 outline-none"
                        />
                    </div>

                    <button
                        onClick={handleContinue}
                        disabled={!displayName.trim() || saving}
                        className="w-full py-4 bg-coral text-white rounded-xl font-semibold disabled:opacity-50 hover:bg-coral/90 transition-colors"
                    >
                        {saving ? 'Saving...' : 'Continue →'}
                    </button>
                </div>
            </div>
        </div>
    );
}
