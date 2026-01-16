/**
 * Activity Discovery Service
 * 
 * Uses /api/discover route for Gemini AI suggestions
 * Falls back to curated mock data if API unavailable
 */

import { ActivitySuggestion } from '@/components/ActivitySuggestionCard';

// Curated mock data for NZ destinations (fallback)
const LOCATION_ACTIVITIES: Record<string, ActivitySuggestion[]> = {
    'queenstown': [
        { id: 'q1', name: 'Skyline Gondola & Luge', category: 'adventure', rating: 4.6, imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400', externalUrl: 'https://www.skyline.co.nz/en/queenstown/', familyFriendly: true, description: 'Scenic gondola ride with stunning views and luge tracks' },
        { id: 'q2', name: 'Fergburger', category: 'food', rating: 4.7, imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', externalUrl: 'https://www.fergburger.com/', familyFriendly: true, description: 'World-famous gourmet burgers' },
        { id: 'q3', name: 'Shotover Jet', category: 'adventure', rating: 4.8, imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400', externalUrl: 'https://www.shotoverjet.com/', familyFriendly: false, description: 'Thrilling jet boat through narrow canyons' },
        { id: 'q4', name: 'Milford Sound Day Trip', category: 'outdoor', rating: 4.9, imageUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400', externalUrl: 'https://www.realjourneys.co.nz/', familyFriendly: true, description: 'Scenic cruise through stunning fiord' },
        { id: 'q5', name: 'Kiwi Birdlife Park', category: 'culture', rating: 4.3, imageUrl: 'https://images.unsplash.com/photo-1474511320723-9a56873571b7?w=400', externalUrl: 'https://www.kiwibird.co.nz/', familyFriendly: true, description: 'Meet native NZ birds including kiwi' }
    ],
    'auckland': [
        { id: 'a1', name: 'Sky Tower', category: 'adventure', rating: 4.6, imageUrl: 'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=400', externalUrl: 'https://www.skycityauckland.co.nz/sky-tower/', familyFriendly: true, description: 'Iconic landmark with 360° views and SkyWalk' },
        { id: 'a2', name: 'Auckland War Memorial Museum', category: 'culture', rating: 4.7, imageUrl: 'https://images.unsplash.com/photo-1565060169194-19fabf63012c?w=400', externalUrl: 'https://www.aucklandmuseum.com/', familyFriendly: true, description: 'World-class museum with Māori treasures' },
        { id: 'a3', name: 'Waiheke Island Wine Tour', category: 'food', rating: 4.8, imageUrl: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=400', externalUrl: 'https://www.fullers.co.nz/', familyFriendly: false, description: 'Award-winning wineries on beautiful island' },
        { id: 'a4', name: 'Kelly Tarlton\'s SEA LIFE', category: 'indoor', rating: 4.4, imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400', externalUrl: 'https://www.kellytarltons.co.nz/', familyFriendly: true, description: 'Underwater aquarium with sharks and penguins' },
        { id: 'a5', name: 'Rangitoto Island Summit', category: 'outdoor', rating: 4.5, imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400', externalUrl: 'https://www.doc.govt.nz/rangitoto', familyFriendly: true, description: 'Volcanic island hike with harbour views' }
    ],
    'wellington': [
        { id: 'w1', name: 'Te Papa Museum', category: 'culture', rating: 4.8, imageUrl: 'https://images.unsplash.com/photo-1565060169194-19fabf63012c?w=400', externalUrl: 'https://www.tepapa.govt.nz/', familyFriendly: true, description: 'Free national museum with interactive exhibits' },
        { id: 'w2', name: 'Wellington Cable Car', category: 'adventure', rating: 4.5, imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400', externalUrl: 'https://www.wellingtoncablecar.co.nz/', familyFriendly: true, description: 'Historic funicular with city views' },
        { id: 'w3', name: 'Zealandia Ecosanctuary', category: 'outdoor', rating: 4.7, imageUrl: 'https://images.unsplash.com/photo-1474511320723-9a56873571b7?w=400', externalUrl: 'https://www.visitzealandia.com/', familyFriendly: true, description: 'Predator-free wildlife sanctuary' },
        { id: 'w4', name: 'Weta Workshop', category: 'culture', rating: 4.6, imageUrl: 'https://images.unsplash.com/photo-1565060169194-19fabf63012c?w=400', externalUrl: 'https://www.wetaworkshop.com/', familyFriendly: true, description: 'Behind the scenes of Lord of the Rings' }
    ],
    'rotorua': [
        { id: 'r1', name: 'Wai-O-Tapu Thermal Wonderland', category: 'outdoor', rating: 4.7, imageUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400', externalUrl: 'https://www.waiotapu.co.nz/', familyFriendly: true, description: 'Colorful geothermal pools and geysers' },
        { id: 'r2', name: 'Hobbiton Movie Set', category: 'culture', rating: 4.9, imageUrl: 'https://images.unsplash.com/photo-1474511320723-9a56873571b7?w=400', externalUrl: 'https://www.hobbitontours.com/', familyFriendly: true, description: 'Visit the real Shire from LOTR' },
        { id: 'r3', name: 'Skyline Rotorua Luge', category: 'adventure', rating: 4.5, imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400', externalUrl: 'https://www.skyline.co.nz/en/rotorua/', familyFriendly: true, description: 'Gondola and gravity-powered luge tracks' }
    ]
};

const DEFAULT_ACTIVITIES: ActivitySuggestion[] = [
    { id: 'def1', name: 'Local Walking Tour', category: 'outdoor', rating: 4.0, imageUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400', familyFriendly: true, description: 'Explore the local area on foot' },
    { id: 'def2', name: 'Local Restaurant', category: 'food', rating: 4.2, imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', familyFriendly: true, description: 'Try local cuisine' }
];

export interface DiscoveryFilters {
    category?: string;
    familyFriendly?: boolean;
}

export async function discoverActivities(
    location: string,
    filters?: DiscoveryFilters
): Promise<ActivitySuggestion[]> {
    // Try API first
    try {
        const response = await fetch('/api/discover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                location,
                familyFriendly: filters?.familyFriendly
            })
        });

        if (response.ok) {
            const data = await response.json();
            console.log(`Discovery source: ${data.source}`);

            let activities = data.activities as ActivitySuggestion[];

            // Apply category filter client-side
            if (filters?.category && filters.category !== 'all' && filters.category !== 'Family Friendly') {
                activities = activities.filter(a =>
                    a.category.toLowerCase() === filters.category?.toLowerCase()
                );
            }

            return activities;
        }
    } catch (error) {
        console.log('API unavailable, using fallback');
    }

    // Fallback to curated mock data
    let activities = getMockActivities(location);

    if (filters) {
        if (filters.familyFriendly) {
            activities = activities.filter(a => a.familyFriendly);
        }
        if (filters.category && filters.category !== 'all') {
            if (filters.category.toLowerCase() === 'family friendly') {
                activities = activities.filter(a => a.familyFriendly);
            } else {
                activities = activities.filter(a =>
                    a.category.toLowerCase() === filters.category?.toLowerCase()
                );
            }
        }
    }

    return activities;
}

function getMockActivities(location: string): ActivitySuggestion[] {
    const key = location.toLowerCase().trim();

    if (LOCATION_ACTIVITIES[key]) {
        return LOCATION_ACTIVITIES[key];
    }

    for (const [loc, activities] of Object.entries(LOCATION_ACTIVITIES)) {
        if (key.includes(loc) || loc.includes(key)) {
            return activities;
        }
    }

    return DEFAULT_ACTIVITIES;
}

export function getAvailableCategories(): string[] {
    return ['Family Friendly', 'Outdoor', 'Indoor', 'Food', 'Culture', 'Adventure'];
}
