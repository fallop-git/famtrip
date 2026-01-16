'use client';

import { useState } from 'react';

interface FilterChipsProps {
    categories: string[];
    selectedCategory: string | null;
    onSelect: (category: string | null) => void;
}

export function FilterChips({ categories, selectedCategory, onSelect }: FilterChipsProps) {
    return (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map((category) => (
                <button
                    key={category}
                    onClick={() => onSelect(selectedCategory === category ? null : category)}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all
                        ${selectedCategory === category
                            ? 'bg-coral text-white shadow-md'
                            : 'bg-white text-gray-700 border border-gray-200 hover:border-coral hover:text-coral'
                        }`}
                >
                    {category}
                </button>
            ))}
        </div>
    );
}
