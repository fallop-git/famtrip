'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !loading) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-md w-full text-center space-y-8">
        <div>
          <h1 className="text-4xl font-extrabold text-blue-900 tracking-tight">FamTrip</h1>
          <p className="mt-4 text-lg text-gray-600">
            Plan your next family adventure, together.
          </p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-xl space-y-6">
          <div className="space-y-4">
            <button
              onClick={() => signInWithGoogle()}
              disabled={loading}
              className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 md:text-lg transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Loading...' : 'Sign in with Google'}
            </button>

            <div className="text-xs text-center text-gray-400">
              By signing in, you agree to start planning awesome trips.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center text-sm text-gray-500">
          <div>
            <span className="block text-2xl mb-1">🗺️</span>
            Collaborative Itineraries
          </div>
          <div>
            <span className="block text-2xl mb-1">🗳️</span>
            Family Voting
          </div>
          <div>
            <span className="block text-2xl mb-1">🌤️</span>
            Smart Suggestions
          </div>
        </div>
      </div>
    </div>
  );
}
