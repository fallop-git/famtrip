"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, CardHeader, CardContent, Avatar } from "@/components/ui";
import { AvatarPicker } from "@/components/ui/AvatarPicker";
import { updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Camera, Edit2, Save, X, RefreshCw } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useTrip } from "@/contexts/TripContext";
import { useDestinationTheme } from "@/components/DestinationBackground";

export default function ProfilePage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [isEditing, setIsEditing] = useState(false);

    // Form State
    const [displayName, setDisplayName] = useState("");
    const [selectedAvatar, setSelectedAvatar] = useState("");
    const [ageGroup, setAgeGroup] = useState("adult");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        } else if (user) {
            setDisplayName(user.displayName || "");
            setSelectedAvatar(user.photoURL || "");
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return <div className="p-4 text-center">Loading...</div>;
    }

    const handleLogout = async () => {
        await logout();
        router.push("/login");
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // If avatar is a large data URL, warn user
            let avatarToSave = selectedAvatar;
            if (avatarToSave?.startsWith('data:') && avatarToSave.length > 500000) {
                // Data URL too large for Firestore (1MB limit per doc)
                alert("Image too large. Please use a smaller image or use the AI avatar feature.");
                setSaving(false);
                return;
            }

            // Create timeout wrapper
            const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> => {
                return Promise.race([
                    promise,
                    new Promise<T>((_, reject) =>
                        setTimeout(() => reject(new Error('Operation timed out')), ms)
                    )
                ]);
            };

            // Update Auth Profile (with 10s timeout)
            await withTimeout(updateProfile(user, {
                displayName: displayName,
                photoURL: avatarToSave || undefined
            }), 10000);

            // Update Firestore User Doc (with 10s timeout)
            await withTimeout(setDoc(doc(db, "users", user.uid), {
                email: user.email,
                displayName: displayName,
                photoURL: avatarToSave,
                ageGroup: ageGroup,
                updatedAt: new Date().toISOString()
            }, { merge: true }), 10000);

            setIsEditing(false);
        } catch (error: any) {
            console.error("Error updating profile:", error);
            if (error.message === 'Operation timed out') {
                alert("Save timed out. Please check your internet connection.");
            } else {
                alert("Failed to save profile: " + error.message);
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4 max-w-lg mx-auto">
            <Card>
                <CardHeader className="flex flex-row justify-between items-center">
                    <h2 className="text-xl font-bold">My Profile</h2>
                    {!isEditing && (
                        <Button onClick={() => setIsEditing(true)} size="sm" variant="outline" className="text-coral border-none shadow-none">
                            <Edit2 size={16} className="mr-1" /> Edit
                        </Button>
                    )}
                </CardHeader>
                <CardContent className="flex flex-col items-center space-y-6">
                    {/* Avatar Display / Picker */}
                    <div className="relative group">
                        <Avatar
                            src={selectedAvatar || undefined}
                            emoji={user.email?.[0].toUpperCase() || "?"}
                            className="w-24 h-24 text-3xl border-4 border-white shadow-md"
                        />
                        {isEditing && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                <Camera className="text-white" />
                            </div>
                        )}
                    </div>

                    {isEditing ? (
                        <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                            {/* Display Name Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="input w-full"
                                    placeholder="Enter your name"
                                />
                            </div>

                            {/* Age Group Selector */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Family Role</label>
                                <div className="flex gap-2">
                                    {['adult', 'teen', 'child'].map((role) => (
                                        <button
                                            key={role}
                                            onClick={() => setAgeGroup(role)}
                                            className={`px-4 py-2 rounded-full text-sm font-medium border ${ageGroup === role
                                                ? 'bg-teal text-white border-teal'
                                                : 'bg-white text-gray-600 border-gray-200 hover:border-teal'
                                                } capitalize`}
                                        >
                                            {role}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Avatar Picker */}
                            <div className="border-t border-gray-100 pt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Change Avatar</label>
                                <AvatarPicker
                                    userId={user.uid}
                                    onAvatarSelect={setSelectedAvatar}
                                    currentAvatar={selectedAvatar}
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    onClick={handleSave}
                                    className="flex-1 btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? <span className="animate-spin mr-2">⏳</span> : <Save size={18} className="mr-2" />}
                                    Save Changes
                                </Button>
                                <Button
                                    onClick={() => setIsEditing(false)}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    <X size={18} className="mr-2" /> Cancel
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center space-y-2">
                            <h3 className="font-bold text-2xl text-gray-900">{user.displayName || "Family Member"}</h3>
                            <p className="text-gray-500">{user.email}</p>
                            <div className="pt-6">
                                <Button
                                    onClick={handleLogout}
                                    variant="outline"
                                    className="w-full text-red-500 hover:bg-red-50 border-red-200"
                                >
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Appearance Settings */}
            <Card>
                <CardHeader>
                    <h2 className="text-xl font-bold">Appearance</h2>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Dark Mode Toggle */}
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium">Dark Mode</p>
                            <p className="text-sm text-gray-500">Switch between light and dark themes</p>
                        </div>
                        <DarkModeToggle />
                    </div>

                    {/* Accessibility Mode */}
                    <div>
                        <label className="block font-medium mb-2">Accessibility Mode</label>
                        <AccessibilityModeSelect />
                    </div>

                    {/* Theme Selector */}
                    <div>
                        <label className="block font-medium mb-2">Color Theme</label>
                        <ThemeSelect />
                    </div>

                    {/* AI Destination Themes Section */}
                    <div className="border-t pt-6">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <p className="font-medium">AI Destination Themes</p>
                                <p className="text-sm text-gray-500">Auto-generate themes based on trip location</p>
                            </div>
                            <DestinationThemeToggle />
                        </div>
                        <DestinationThemePreview />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

// Dark Mode Toggle Component
function DarkModeToggle() {
    const { colorMode, setColorMode, effectiveColorMode } = useTheme();

    const toggle = () => {
        if (colorMode === 'system') {
            setColorMode(effectiveColorMode === 'light' ? 'dark' : 'light');
        } else {
            setColorMode(colorMode === 'light' ? 'dark' : 'light');
        }
    };

    return (
        <button
            data-testid="dark-mode-toggle"
            onClick={toggle}
            className="relative w-14 h-8 rounded-full transition-colors"
            style={{
                backgroundColor: effectiveColorMode === 'dark' ? 'var(--color-teal)' : '#d1d5db'
            }}
        >
            <span
                className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-200 flex items-center justify-center text-sm"
                style={{
                    transform: effectiveColorMode === 'dark' ? 'translateX(1.75rem)' : 'translateX(0.25rem)'
                }}
            >
                {effectiveColorMode === 'dark' ? '🌙' : '☀️'}
            </span>
        </button>
    );
}

// Accessibility Mode Selector
function AccessibilityModeSelect() {
    const { accessibilityMode, setAccessibilityMode } = useTheme();

    return (
        <select
            data-testid="accessibility-mode"
            value={accessibilityMode}
            onChange={(e) => setAccessibilityMode(e.target.value as any)}
            className="input w-full"
        >
            <option value="standard">Standard</option>
            <option value="old-eyes">Old Eyes (Large Text, High Contrast)</option>
            <option value="neurodiverse">Neurodiverse (ADHD/Dyslexia Friendly)</option>
        </select>
    );
}

// Theme Selector with Color Preview
function ThemeSelect() {
    const { theme, setTheme } = useTheme();

    const themes = [
        { value: 'default', label: 'Default', colors: ['#F07167', '#00AFB9'] },
        { value: 'beach', label: 'Beach', colors: ['#0077B6', '#F4D35E'] },
        { value: 'mountain', label: 'Mountain', colors: ['#2D6A4F', '#95D5B2'] },
        { value: 'urban', label: 'Urban', colors: ['#2B2D42', '#EF476F'] },
    ];

    return (
        <div className="grid grid-cols-2 gap-3">
            {themes.map((t) => (
                <button
                    key={t.value}
                    data-testid={t.value === theme ? 'theme-select-active' : `theme-${t.value}`}
                    onClick={() => setTheme(t.value as any)}
                    className={`p-3 rounded-xl border-2 transition-all ${theme === t.value
                        ? 'border-gray-900 shadow-md'
                        : 'border-gray-200 hover:border-gray-400'
                        }`}
                >
                    <div className="flex gap-1 mb-2 justify-center">
                        {t.colors.map((color, i) => (
                            <div
                                key={i}
                                className="w-6 h-6 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                        ))}
                    </div>
                    <p className="text-sm font-medium">{t.label}</p>
                </button>
            ))}
        </div>
    );
}

// Destination Theme Toggle (enable/disable AI themes)
function DestinationThemeToggle() {
    const [enabled, setEnabled] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('famtrip-ai-themes-enabled') !== 'false';
        }
        return true;
    });

    const toggle = () => {
        const newValue = !enabled;
        setEnabled(newValue);
        localStorage.setItem('famtrip-ai-themes-enabled', String(newValue));
        // Reload to apply change
        if (!newValue) {
            // Clear any applied destination theme
            document.documentElement.style.removeProperty('--color-coral');
            document.documentElement.style.removeProperty('--color-teal');
        }
    };

    return (
        <button
            onClick={toggle}
            className={`relative w-14 h-8 rounded-full transition-colors ${enabled ? 'bg-coral' : 'bg-gray-300'
                }`}
        >
            <span
                className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform duration-200 flex items-center justify-center text-sm"
                style={{
                    transform: enabled ? 'translateX(1.75rem)' : 'translateX(0.25rem)'
                }}
            >
                {enabled ? '✨' : '⏸️'}
            </span>
        </button>
    );
}

// Destination Theme Preview showing current trip's generated theme
function DestinationThemePreview() {
    const { activeTrip } = useTrip();
    const { theme, isLoading, regenerate } = useDestinationTheme();

    if (!activeTrip) {
        return (
            <div className="bg-gray-50 rounded-xl p-4 text-center">
                <p className="text-gray-500 text-sm">
                    📍 No active trip selected
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    Select a trip to see its destination theme
                </p>
            </div>
        );
    }

    if (isLoading && !theme) {
        return (
            <div className="bg-gray-50 rounded-xl p-4 text-center">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-coral" />
                <p className="text-gray-500 text-sm">
                    Generating theme for {activeTrip.location}...
                </p>
            </div>
        );
    }

    if (!theme) {
        return (
            <div className="bg-gray-50 rounded-xl p-4 text-center">
                <p className="text-gray-500 text-sm">
                    📍 {activeTrip.location}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    View the trip to generate its destination theme
                </p>
            </div>
        );
    }

    return (
        <div
            className="rounded-xl p-4 border"
            style={{
                background: `linear-gradient(135deg, ${theme.colors.primary}10 0%, ${theme.colors.secondary}10 100%)`,
                borderColor: `${theme.colors.primary}30`
            }}
        >
            {/* Header with motif and trip info */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <span className="text-4xl">{theme.motif}</span>
                    <div>
                        <p className="font-semibold">{activeTrip.name}</p>
                        <p className="text-sm text-gray-600">{theme.city || activeTrip.location}, {theme.country}</p>
                    </div>
                </div>
                <button
                    onClick={regenerate}
                    disabled={isLoading}
                    className="p-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
                    title="Regenerate theme"
                >
                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Inspiration text */}
            {theme.inspiration && (
                <p className="text-sm text-gray-700 mb-4 italic bg-white/50 rounded-lg p-3">
                    "{theme.inspiration}"
                </p>
            )}

            {/* Color swatches */}
            <div className="flex gap-2 mb-3">
                <div
                    className="flex-1 h-10 rounded-lg flex items-center justify-center text-white text-xs font-medium shadow-sm"
                    style={{ backgroundColor: theme.colors.primary }}
                >
                    Primary
                </div>
                <div
                    className="flex-1 h-10 rounded-lg flex items-center justify-center text-white text-xs font-medium shadow-sm"
                    style={{ backgroundColor: theme.colors.secondary }}
                >
                    Secondary
                </div>
                <div
                    className="flex-1 h-10 rounded-lg flex items-center justify-center text-white text-xs font-medium shadow-sm"
                    style={{ backgroundColor: theme.colors.accent }}
                >
                    Accent
                </div>
            </div>

            {/* Pattern info */}
            <div className="flex justify-between text-xs text-gray-500">
                <span>Pattern: <strong className="capitalize">{theme.pattern}</strong></span>
                {theme.countryCode && <span>🏳️ {theme.countryCode}</span>}
            </div>
        </div>
    );
}
