'use client';

import { useState } from 'react';
import { TravelType, TravelItem } from '@/types/travel';
import { X, Plane, Train, Hotel, Car, Calendar, MapPin, Link as LinkIcon, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface AddTravelModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<TravelItem>) => Promise<void>;
    defaultDate: string;
}

const TRAVEL_TYPES: { id: TravelType; label: string; icon: any }[] = [
    { id: 'flight', label: 'Flight', icon: Plane },
    { id: 'train', label: 'Train', icon: Train },
    { id: 'car', label: 'Car/Transfer', icon: Car },
    { id: 'accommodation', label: 'Stay', icon: Hotel },
    { id: 'other', label: 'Other', icon: FileText },
];

export function AddTravelModal({ isOpen, onClose, onSave, defaultDate }: AddTravelModalProps) {
    const [type, setType] = useState<TravelType>('flight');
    const [name, setName] = useState('');
    const [reference, setReference] = useState('');

    const [startDate, setStartDate] = useState(defaultDate);
    const [startTime, setStartTime] = useState('12:00');
    const [endDate, setEndDate] = useState(defaultDate);
    const [endTime, setEndTime] = useState('14:00');

    // Smart handlers
    const handleStartDateChange = (newDate: string) => {
        setStartDate(newDate);
        // If end date was same as start date, update it too
        if (endDate === startDate) {
            setEndDate(newDate);
        }
    };

    const handleStartTimeChange = (newTime: string) => {
        setStartTime(newTime);
        // Default end time to +2 hours
        const [hours, mins] = newTime.split(':').map(Number);
        const date = new Date();
        date.setHours(hours + 2, mins);
        const endH = String(date.getHours()).padStart(2, '0');
        const endM = String(date.getMinutes()).padStart(2, '0');
        setEndTime(`${endH}:${endM}`);
    };
    const [location, setLocation] = useState('');
    const [link, setLink] = useState('');
    const [notes, setNotes] = useState('');

    if (!isOpen) return null;

    const handleSave = async () => {
        const startISO = `${startDate}T${startTime}`;
        const endISO = `${endDate}T${endTime}`;

        await onSave({
            type,
            name,
            reference,
            location,
            link,
            notes,
            startDate: startISO,
            endDate: endISO
        });
        onClose();
        resetForm();
    };

    const resetForm = () => {
        setType('flight');
        setName('');
        setReference('');
        setLocation('');
        setLink('');
        setNotes('');
    };

    const SelectedIcon = TRAVEL_TYPES.find(t => t.id === type)?.icon || FileText;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                <div className="p-4 border-b flex justify-between items-center bg-blue-50/50">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                        <span className="bg-blue-100 p-1.5 rounded-lg text-blue-600"><SelectedIcon size={18} /></span>
                        Add Travel Detail
                    </h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-4 space-y-4 overflow-y-auto flex-1">
                    {/* Type Selector */}
                    <div className="flex gap-2 p-1 bg-gray-50 rounded-xl overflow-x-auto">
                        {TRAVEL_TYPES.map(t => (
                            <button
                                key={t.id}
                                onClick={() => setType(t.id)}
                                className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap
                                    ${type === t.id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
                            >
                                <t.icon size={14} />
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {type === 'flight' ? 'Flight Name (e.g. LHR -> JFK)' :
                                    type === 'accommodation' ? 'Hotel / Airbnb Name' : 'Name'}
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder={
                                    type === 'flight' ? "e.g. Flight to Rome" :
                                        type === 'accommodation' ? "e.g. The Ritz" :
                                            "e.g. Train to Paris"
                                }
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                autoFocus
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {type === 'flight' ? 'Flight Number' : 'Reference / Confirmation'}
                            </label>
                            <input
                                type="text"
                                value={reference}
                                onChange={e => setReference(e.target.value)}
                                placeholder="Optional"
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                            />
                        </div>

                        {/* Dates & Times */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Starts / Departs</label>
                            <div className="flex gap-2">
                                <input type="date" value={startDate} onChange={e => handleStartDateChange(e.target.value)} className="w-full p-2 bg-gray-50 rounded-lg border border-gray-200 text-sm" />
                                <input type="time" value={startTime} onChange={e => handleStartTimeChange(e.target.value)} className="w-24 p-2 bg-gray-50 rounded-lg border border-gray-200 text-sm" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Ends / Arrives / Check-out</label>
                            <div className="flex gap-2">
                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-2 bg-gray-50 rounded-lg border border-gray-200 text-sm" />
                                <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-24 p-2 bg-gray-50 rounded-lg border border-gray-200 text-sm" />
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Location / Airport</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="Address or Code" className="w-full pl-9 p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none" />
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Link (Booking/Boarding Pass)</label>
                            <div className="relative">
                                <LinkIcon className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                <input type="text" value={link} onChange={e => setLink(e.target.value)} placeholder="https://..." className="w-full pl-9 p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-gray-50 flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose} className="border-gray-200 bg-white hover:bg-gray-100 text-gray-700">Cancel</Button>
                    <Button onClick={handleSave} disabled={!name.trim()} className="bg-blue-600 hover:bg-blue-700 text-white border-none shadow-blue-500/20 shadow-lg">Save</Button>
                </div>
            </div>
        </div>
    );
}
