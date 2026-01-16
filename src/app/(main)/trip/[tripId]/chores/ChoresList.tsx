'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Chore } from '@/types/chore';
import { UserProfile } from '@/types/family';
import { Plus, Check, Trash2, User, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ChoresListProps {
    familyMembers: UserProfile[];
}

export function ChoresList({ familyMembers }: ChoresListProps) {
    const { user } = useAuth();
    const { activeTrip } = useTrip();
    const [chores, setChores] = useState<Chore[]>([]);
    const [isAdding, setIsAdding] = useState(false);
    const [newChoreTitle, setNewChoreTitle] = useState('');
    const [assignedTo, setAssignedTo] = useState<string>('unassigned');

    useEffect(() => {
        if (!activeTrip?.id) return;

        const q = query(
            collection(db, 'chores'),
            where('tripId', '==', activeTrip.id)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const choresData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Chore[];
            // Sort: Incomplete first, then by creation
            choresData.sort((a, b) => {
                if (a.completed === b.completed) return 0;
                return a.completed ? 1 : -1;
            });
            setChores(choresData);
        });

        return () => unsubscribe();
    }, [activeTrip?.id]);

    const handleAddChore = async () => {
        if (!activeTrip?.id || !newChoreTitle.trim() || !user) return;

        try {
            await addDoc(collection(db, 'chores'), {
                title: newChoreTitle.trim(),
                assignedTo,
                completed: false,
                tripId: activeTrip.id,
                createdAt: serverTimestamp(),
                createdBy: user.uid
            });
            setNewChoreTitle('');
            setIsAdding(false);
            setAssignedTo('unassigned');
        } catch (error) {
            console.error('Error adding chore:', error);
        }
    };

    const toggleComplete = async (chore: Chore) => {
        try {
            await updateDoc(doc(db, 'chores', chore.id), {
                completed: !chore.completed
            });
        } catch (error) {
            console.error('Error updating chore:', error);
        }
    };

    const deleteChore = async (choreId: string) => {
        try {
            await deleteDoc(doc(db, 'chores', choreId));
        } catch (error) {
            console.error('Error deleting chore:', error);
        }
    };

    if (!activeTrip) return null;

    return (
        <div className="space-y-6 pb-20">
            <div className="flex justify-between items-center bg-teal-50 p-4 rounded-2xl">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Chores</h2>
                    <p className="text-sm text-gray-500">Keep the holiday home tidy.</p>
                </div>
                <Button onClick={() => setIsAdding(true)} size="sm" className="bg-teal-600 hover:bg-teal-700 shadow-teal-200 shadow-lg border-none">
                    <Plus size={16} className="mr-2" /> Add Chore
                </Button>
            </div>

            {isAdding && (
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4 animate-in fade-in zoom-in-95">
                    <h3 className="font-semibold text-gray-900">New Chore</h3>
                    <input
                        type="text"
                        placeholder="Chore name (e.g., Wash Dishes, Take out Trash)"
                        value={newChoreTitle}
                        onChange={(e) => setNewChoreTitle(e.target.value)}
                        className="w-full p-3 bg-gray-50 rounded-lg border-0 focus:ring-2 focus:ring-teal-500/20 outline-none"
                        autoFocus
                    />

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Assign To</label>
                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={() => setAssignedTo('unassigned')}
                                className={`px-3 py-1.5 rounded-full border text-sm transition-all
                                    ${assignedTo === 'unassigned' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600'}`}
                            >
                                Anyone
                            </button>
                            {familyMembers.map(member => (
                                <button
                                    key={member.uid}
                                    onClick={() => setAssignedTo(member.uid)}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all
                                        ${assignedTo === member.uid
                                            ? 'bg-teal-100 border-teal-200 text-teal-800'
                                            : 'bg-white border-gray-200 text-gray-600 hover:border-teal-200'}`}
                                >
                                    <div className="w-5 h-5 rounded-full bg-teal-200 flex items-center justify-center text-[10px] font-bold overflow-hidden">
                                        {member.photoURL ? (
                                            <img src={member.photoURL} alt={member.displayName} className="w-full h-full object-cover" />
                                        ) : (
                                            member.displayName?.[0] || '?'
                                        )}
                                    </div>
                                    <span className="text-xs font-medium">{member.displayName?.split(' ')[0]}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="outline" className="border-none shadow-none" onClick={() => setIsAdding(false)}>Cancel</Button>
                        <Button onClick={handleAddChore} disabled={!newChoreTitle.trim()} className="bg-teal-600 hover:bg-teal-700 text-white">Save Chore</Button>
                    </div>
                </div>
            )}

            <div className="space-y-3">
                {chores.length === 0 && !isAdding ? (
                    <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border-2 border-dashed border-gray-100">
                        <Sparkles className="mx-auto text-teal-200 mb-3" size={32} />
                        <p>No chores! Enjoy the relaxation.</p>
                    </div>
                ) : (
                    chores.map(chore => {
                        const assignee = familyMembers.find(m => m.uid === chore.assignedTo);

                        return (
                            <div
                                key={chore.id}
                                className={`group flex items-center justify-between p-4 bg-white rounded-xl border transition-all
                                    ${chore.completed
                                        ? 'border-gray-100 bg-gray-50/50 opacity-60'
                                        : 'border-gray-100 shadow-sm hover:border-teal-200 hover:shadow-md'}`}
                            >
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => toggleComplete(chore)}
                                        aria-label="Mark complete"
                                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors
                                            ${chore.completed
                                                ? 'bg-teal-500 border-teal-500 text-white'
                                                : 'border-gray-300 hover:border-teal-400 text-transparent hover:bg-teal-50'}`}
                                    >
                                        <Check size={14} />
                                    </button>
                                    <div>
                                        <p className={`font-medium text-gray-900 ${chore.completed ? 'line-through text-gray-500' : ''}`}>
                                            {chore.title}
                                        </p>

                                        <div className="flex items-center gap-2 mt-1">
                                            {chore.assignedTo === 'unassigned' ? (
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <User size={10} /> Any
                                                </span>
                                            ) : (
                                                <span className="text-xs text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                                                    <div className="w-3 h-3 rounded-full bg-teal-200 flex items-center justify-center text-[6px] text-teal-800 overflow-hidden">
                                                        {assignee?.photoURL ? <img src={assignee.photoURL} className="w-full h-full object-cover" /> : assignee?.displayName?.[0]}
                                                    </div>
                                                    {assignee?.displayName?.split(' ')[0] || 'Unknown'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => deleteChore(chore.id)}
                                    className="text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all p-2"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    );
}
