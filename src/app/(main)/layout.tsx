"use client";

import { BottomNav } from "@/components/ui/BottomNav";
import { TripProvider } from "@/contexts/TripContext";
import { TripDropdown } from "@/components/TripDropdown";
import { useRouter } from "next/navigation";
import { User } from "lucide-react";

export default function MainLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();

    return (
        <TripProvider>
            <div className="flex flex-col min-h-screen bg-gray-50">
                {/* Top Header with Trip Dropdown */}
                <header className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3">
                    <div className="max-w-4xl mx-auto flex items-center justify-between">
                        <TripDropdown />
                        <button
                            onClick={() => router.push('/profile')}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            aria-label="Profile"
                        >
                            <User size={22} className="text-gray-600" />
                        </button>
                    </div>
                </header>

                <main className="flex-1 w-full max-w-4xl mx-auto pb-20">
                    {children}
                </main>
                <BottomNav />
            </div>
        </TripProvider>
    );
}
