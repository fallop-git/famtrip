'use client';

import { useState } from 'react';
import { CreatePollInput, PollOption } from '@/types/poll';
import { createPoll } from '@/services/pollService';
import { useAuth } from '@/contexts/AuthContext';
import { X, Plus, Trash2 } from 'lucide-react';

interface CreatePollFormProps {
    tripId: string;
    onClose: () => void;
    onCreated?: (pollId: string) => void;
    initialOptions?: string[];  // Pre-filled options (e.g., from activities)
}

export function CreatePollForm({ tripId, onClose, onCreated, initialOptions = [] }: CreatePollFormProps) {
    const { user } = useAuth();
    const [question, setQuestion] = useState('');
    const [options, setOptions] = useState<string[]>(
        initialOptions.length >= 2 ? initialOptions : ['', '']
    );
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const addOption = () => {
        if (options.length < 6) {
            setOptions([...options, '']);
        }
    };

    const removeOption = (index: number) => {
        if (options.length > 2) {
            setOptions(options.filter((_, i) => i !== index));
        }
    };

    const updateOption = (index: number, value: string) => {
        const newOptions = [...options];
        newOptions[index] = value;
        setOptions(newOptions);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setError('');

        // Validation
        if (!question.trim()) {
            setError('Please enter a question');
            return;
        }

        const validOptions = options.filter(o => o.trim());
        if (validOptions.length < 2) {
            setError('Please add at least 2 options');
            return;
        }

        setSubmitting(true);
        try {
            const pollInput: CreatePollInput = {
                tripId,
                question: question.trim(),
                options: validOptions.map(text => ({
                    id: `opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    text: text.trim(),
                    votes: []
                }))
            };

            const pollId = await createPoll(pollInput, user.uid);
            onCreated?.(pollId);
            onClose();
        } catch (err) {
            console.error('Error creating poll:', err);
            setError('Failed to create poll');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <h2 className="text-xl font-bold">Create a Poll</h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    {/* Question */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            What are you deciding?
                        </label>
                        <input
                            type="text"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            placeholder="e.g., What should we do on Tuesday?"
                            className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-coral focus:border-coral"
                            maxLength={100}
                        />
                    </div>

                    {/* Options */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Options ({options.length}/6)
                        </label>
                        <div className="space-y-2">
                            {options.map((option, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-full bg-coral/10 text-coral text-sm flex items-center justify-center font-medium">
                                        {i + 1}
                                    </span>
                                    <input
                                        type="text"
                                        value={option}
                                        onChange={(e) => updateOption(i, e.target.value)}
                                        placeholder={`Option ${i + 1}`}
                                        className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral focus:border-coral"
                                        maxLength={50}
                                    />
                                    {options.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => removeOption(i)}
                                            className="p-2 text-gray-400 hover:text-red-500"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {options.length < 6 && (
                            <button
                                type="button"
                                onClick={addOption}
                                className="mt-2 text-sm text-coral hover:text-coral/80 flex items-center gap-1"
                            >
                                <Plus size={16} /> Add another option
                            </button>
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <p className="text-red-500 text-sm">{error}</p>
                    )}

                    {/* Submit */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 py-3 bg-coral text-white rounded-xl font-medium hover:bg-coral/90 disabled:opacity-50"
                        >
                            {submitting ? 'Creating...' : '🗳️ Create Poll'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
