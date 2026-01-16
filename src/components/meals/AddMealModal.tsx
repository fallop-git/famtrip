'use client';

import { useState } from 'react';
import { UserProfile } from '@/types/family';
import { User, MapPin, X, ChefHat } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface AddMealModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (meal: any) => Promise<void>; // Using any for partial meal data for now, ideally strictly typed
    familyMembers: UserProfile[];
    defaultDate: string;
}

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export function AddMealModal({ isOpen, onClose, onSave, familyMembers, defaultDate }: AddMealModalProps) {
    const [name, setName] = useState('');
    const [type, setType] = useState(() => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 11) return 'Breakfast';
        if (hour >= 11 && hour < 15) return 'Lunch';
        return 'Dinner';
    });
    const [date, setDate] = useState(defaultDate);
    const [isDiningOut, setIsDiningOut] = useState(false);
    const [location, setLocation] = useState('');
    const [cookIds, setCookIds] = useState<string[]>([]);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    if (!isOpen) return null;

    const toggleCook = (uid: string) => {
        setCookIds(prev =>
            prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
        );
    };

    const handleSave = async () => {
        await onSave({
            name,
            type,
            date,
            isDiningOut,
            location: isDiningOut ? location : '',
            cookIds: isDiningOut ? [] : cookIds
        });
        resetForm();
    };

    const resetForm = () => {
        setName('');
        setType('Dinner');
        setIsDiningOut(false);
        setLocation('');
        setCookIds([]);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="p-4 border-b flex justify-between items-center bg-orange-50/50">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                        <span className="bg-orange-100 p-1.5 rounded-lg text-orange-600"><ChefHat size={18} /></span>
                        Plan a Meal
                    </h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-4 space-y-4">
                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">What are we eating?</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Tacos, BBQ, Pasta Night"
                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                            autoFocus
                        />
                    </div>

                    {/* Type & Date Row */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 outline-none"
                            >
                                {MEAL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 outline-none"
                            />
                        </div>
                    </div>

                    {/* Dining Out Toggle */}
                    <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                        <input
                            type="checkbox"
                            id="diningOut"
                            checked={isDiningOut}
                            onChange={(e) => setIsDiningOut(e.target.checked)}
                            className="w-4 h-4 text-orange-500 rounded border-gray-300 focus:ring-orange-500"
                        />
                        <label htmlFor="diningOut" className="text-sm font-medium text-gray-700 cursor-pointer select-none">
                            We are dining out
                        </label>
                    </div>

                    {/* Dynamic Section: Cooks OR Location */}
                    {isDiningOut ? (
                        <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant / Location</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                <input
                                    type="text"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    placeholder="Where are we going?"
                                    className="w-full pl-9 p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 outline-none"
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Who is cooking?</label>
                            <div className="flex flex-wrap gap-2">
                                {familyMembers.map(member => {
                                    const isSelected = cookIds.includes(member.uid);
                                    return (
                                        <button
                                            key={member.uid}
                                            onClick={() => toggleCook(member.uid)}
                                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all
                                                ${isSelected
                                                    ? 'bg-orange-100 border-orange-200 text-orange-800'
                                                    : 'bg-white border-gray-200 text-gray-600 hover:border-orange-200'}`}
                                        >
                                            <div className="w-5 h-5 rounded-full bg-orange-200 flex items-center justify-center text-[10px] font-bold overflow-hidden">
                                                {member.photoURL ? (
                                                    <img src={member.photoURL} alt={member.displayName} className="w-full h-full object-cover" />
                                                ) : (
                                                    member.displayName?.[0] || '?'
                                                )}
                                            </div>
                                            <span className="text-xs font-medium">{member.displayName?.split(' ')[0]}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-4 bg-gray-50 flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose} className="border-gray-200 bg-white hover:bg-gray-100 text-gray-700">
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!name.trim()}
                        className="bg-orange-500 hover:bg-orange-600 text-white border-none shadow-orange-500/20 shadow-lg"
                    >
                        Save Meal
                    </Button>
                </div>
            </div>
        </div>
    );
}
