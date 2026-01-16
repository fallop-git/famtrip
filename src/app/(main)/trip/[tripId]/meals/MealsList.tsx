'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrip } from '@/contexts/TripContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, doc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Meal } from '@/types/meal';
import { UserProfile } from '@/types/family';
import { Plus, Trash2, User, Utensils, MapPin, ChefHat } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AddMealModal } from '@/components/meals/AddMealModal';

interface MealsListProps {
    familyMembers: UserProfile[];
}

export function MealsList({ familyMembers }: MealsListProps) {
    const { user } = useAuth();
    const { activeTrip } = useTrip();
    const [meals, setMeals] = useState<Meal[]>([]);
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        if (!activeTrip?.id) return;

        const q = query(
            collection(db, 'meals'),
            where('tripId', '==', activeTrip.id),
            // orderBy('date', 'asc') // Requires index, adding locally for now might be safer
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const mealsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Meal[];
            // Client-side sort
            mealsData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            setMeals(mealsData);
        });

        return () => unsubscribe();
    }, [activeTrip?.id]);

    const handleSaveMeal = async (mealData: Partial<Meal>) => {
        if (!activeTrip?.id || !user) return;

        try {
            await addDoc(collection(db, 'meals'), {
                ...mealData,
                tripId: activeTrip.id,
                createdAt: serverTimestamp(),
                createdBy: user.uid,
            });
            setIsAdding(false);
        } catch (error) {
            console.error('Error adding meal:', error);
        }
    };

    const deleteMeal = async (mealId: string) => {
        try {
            await deleteDoc(doc(db, 'meals', mealId));
        } catch (error) {
            console.error('Error deleting meal:', error);
        }
    };

    if (!activeTrip) return null;

    // Grouping by Date
    const mealsByDate: { [key: string]: Meal[] } = {};
    meals.forEach(meal => {
        if (!mealsByDate[meal.date]) mealsByDate[meal.date] = [];
        mealsByDate[meal.date].push(meal);
    });

    const sortedDates = Object.keys(mealsByDate).sort();

    return (
        <div className="space-y-6 pb-20">
            <div className="flex justify-between items-center bg-orange-50 p-4 rounded-2xl">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Meal Planner</h2>
                    <p className="text-sm text-gray-500">Coordinate the culinary chaos.</p>
                </div>
                <Button onClick={() => setIsAdding(true)} size="sm" className="bg-orange-500 hover:bg-orange-600 shadow-orange-200 shadow-lg border-none">
                    <Plus size={16} className="mr-2" /> Plan Meal
                </Button>
            </div>

            <AddMealModal
                isOpen={isAdding}
                onClose={() => setIsAdding(false)}
                onSave={handleSaveMeal}
                familyMembers={familyMembers}
                defaultDate={activeTrip.startDate}
            />

            <div className="space-y-6">
                {meals.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border-2 border-dashed border-gray-100">
                        <Utensils className="mx-auto text-gray-300 mb-3" size={32} />
                        <p>No meals planned yet.</p>
                        <p className="text-sm">Click "Plan Meal" to schedule breakfast, lunch, or dinner!</p>
                    </div>
                ) : (
                    sortedDates.map(date => (
                        <div key={date} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h3 className="font-semibold text-gray-500 mb-3 ml-1 sticky top-0 bg-gray-50/95 backdrop-blur-sm py-2">
                                {new Date(date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                            </h3>
                            <div className="grid gap-3">
                                {mealsByDate[date].map(meal => (
                                    <div
                                        key={meal.id}
                                        className="group relative flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:border-orange-200 hover:shadow-md transition-all"
                                    >
                                        <div className="flex items-start gap-4">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0
                                                ${meal.type === 'Breakfast' ? 'bg-amber-100 text-amber-600' :
                                                    meal.type === 'Lunch' ? 'bg-orange-100 text-orange-600' :
                                                        'bg-indigo-100 text-indigo-600'}`}>
                                                <Utensils size={20} />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">{meal.type}</span>
                                                    {meal.isDiningOut && <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded-md">DINING OUT</span>}
                                                </div>
                                                <h4 className="font-semibold text-gray-900 text-lg leading-tight">{meal.name}</h4>
                                                {meal.location && (
                                                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                                        <MapPin size={12} /> {meal.location}
                                                    </p>
                                                )}

                                                {/* Cooks */}
                                                {!meal.isDiningOut && meal.cookIds && meal.cookIds.length > 0 && (
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <ChefHat size={12} className="text-orange-400" />
                                                        <div className="flex -space-x-1">
                                                            {meal.cookIds.map(uid => {
                                                                const member = familyMembers.find(m => m.uid === uid);
                                                                return (
                                                                    <div key={uid} title={member?.displayName || 'Cook'} className="w-5 h-5 rounded-full border border-white bg-gray-100 overflow-hidden">
                                                                        {member?.photoURL ? (
                                                                            <img src={member.photoURL} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            <div className="w-full h-full flex items-center justify-center text-[8px]">{member?.displayName?.[0] || '?'}</div>
                                                                        )}
                                                                    </div>
                                                                )
                                                            })}
                                                        </div>
                                                        <span className="text-xs text-gray-500">Cooking</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => deleteMeal(meal.id)}
                                            className="absolute top-2 right-2 p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all sm:static sm:opacity-100"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
