'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, doc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { TravelItem, TravelType } from '@/types/travel';
import { Plus, Trash2, Plane, Train, Hotel, Car, FileText, Calendar, Clock, MapPin, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AddTravelModal } from '@/components/travel/AddTravelModal';

export function TravelList() {
    const { user } = useAuth();
    const { activeTrip } = useTrip();
    const [items, setItems] = useState<TravelItem[]>([]);
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        if (!activeTrip?.id) return;

        const q = query(
            collection(db, 'travel'),
            where('tripId', '==', activeTrip.id)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as TravelItem[];

            // Sort by start date
            data.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
            setItems(data);
        });

        return () => unsubscribe();
    }, [activeTrip?.id]);

    const handleSave = async (data: Partial<TravelItem>) => {
        if (!activeTrip?.id || !user) return;
        try {
            await addDoc(collection(db, 'travel'), {
                ...data,
                tripId: activeTrip.id,
                createdAt: serverTimestamp(),
                createdBy: user.uid
            });
        } catch (error) {
            console.error('Error adding travel:', error);
        }
    };

    const deleteItem = async (id: string) => {
        try {
            await deleteDoc(doc(db, 'travel', id));
        } catch (error) {
            console.error('Error deleting travel:', error);
        }
    };

    const getIcon = (type: TravelType) => {
        switch (type) {
            case 'flight': return <Plane size={20} />;
            case 'train': return <Train size={20} />;
            case 'accommodation': return <Hotel size={20} />;
            case 'car': return <Car size={20} />;
            default: return <FileText size={20} />;
        }
    };

    const getColor = (type: TravelType) => {
        switch (type) {
            case 'flight': return 'bg-blue-100 text-blue-600';
            case 'train': return 'bg-emerald-100 text-emerald-600';
            case 'accommodation': return 'bg-indigo-100 text-indigo-600';
            case 'car': return 'bg-amber-100 text-amber-600';
            default: return 'bg-gray-100 text-gray-600';
        }
    };

    if (!activeTrip) return null;

    return (
        <div className="space-y-6 pb-20">
            <div className="flex justify-between items-center bg-blue-50 p-4 rounded-2xl">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Travel & Stay</h2>
                    <p className="text-sm text-gray-500">Flights, hotels, and logistics.</p>
                </div>
                <Button onClick={() => setIsAdding(true)} size="sm" className="bg-blue-600 hover:bg-blue-700 shadow-blue-200 shadow-lg border-none" data-testid="add-travel-btn">
                    <Plus size={16} className="mr-2" /> Add Details
                </Button>
            </div>

            <AddTravelModal
                isOpen={isAdding}
                onClose={() => setIsAdding(false)}
                onSave={handleSave}
                defaultDate={activeTrip.startDate}
            />

            <div className="space-y-4">
                {items.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border-2 border-dashed border-gray-100">
                        <Plane className="mx-auto text-blue-200 mb-3" size={32} />
                        <p>No travel details yet.</p>
                        <p className="text-sm">Add flights or hotels to keep everyone updated.</p>
                    </div>
                ) : (
                    items.map(item => (
                        <div key={item.id} className="group relative bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
                            <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${getColor(item.type)}`}>
                                    {getIcon(item.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">{item.type}</span>
                                                {item.reference && <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono">{item.reference}</span>}
                                            </div>
                                            <h3 className="font-semibold text-gray-900 text-lg">{item.name}</h3>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 mt-3">
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Calendar size={14} className="text-gray-400" />
                                            <span>
                                                {new Date(item.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                {item.endDate && ` - ${new Date(item.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`}
                                            </span>
                                        </div>
                                        {item.location && (
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <MapPin size={14} className="text-gray-400" />
                                                <span className="truncate">{item.location}</span>
                                            </div>
                                        )}
                                        {item.link && (
                                            <div className="col-span-1 sm:col-span-2 flex items-center gap-2 text-sm">
                                                <ExternalLink size={14} className="text-blue-400" />
                                                <a href={item.link.startsWith('http') ? item.link : `https://${item.link}`} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline truncate">
                                                    Open Booking / Ticket
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => deleteItem(item.id)}
                                className="absolute top-2 right-2 p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all sm:opacity-0"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
