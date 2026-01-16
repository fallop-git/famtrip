"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, User } from "lucide-react";

export function BottomNav() {
    const pathname = usePathname();

    const isActive = (path: string) => pathname === path || pathname?.startsWith(path + "/");

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 pb-safe">
            <div className="flex justify-around items-center h-16">
                <Link
                    href="/dashboard"
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive("/dashboard") ? "text-coral" : "text-gray-500"
                        }`}
                >
                    <Home size={24} />
                    <span className="text-xs font-medium">Home</span>
                </Link>
                <Link
                    href="/discover"
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive("/discover") ? "text-coral" : "text-gray-500"
                        }`}
                >
                    <Compass size={24} />
                    <span className="text-xs font-medium">Discover</span>
                </Link>
                <Link
                    href="/profile"
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive("/profile") ? "text-coral" : "text-gray-500"
                        }`}
                >
                    <User size={24} />
                    <span className="text-xs font-medium">Profile</span>
                </Link>
            </div>
        </nav>
    );
}
