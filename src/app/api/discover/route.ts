/**
 * Activity Discovery API Route
 * Uses Gemini AI to generate activity suggestions for a destination
 */

import { NextRequest, NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

// Fallback data when API unavailable
const FALLBACK_ACTIVITIES = [
    { id: 'f1', name: 'Local Exploration', category: 'outdoor', rating: 4.0, description: 'Discover local attractions', familyFriendly: true },
    { id: 'f2', name: 'Local Dining', category: 'food', rating: 4.2, description: 'Try local cuisine', familyFriendly: true }
];

export async function POST(request: NextRequest) {
    try {
        const { location, familyFriendly } = await request.json();

        if (!location) {
            return NextResponse.json({ error: 'Location is required' }, { status: 400 });
        }

        if (!GEMINI_API_KEY) {
            console.log('No Gemini API key, returning fallback');
            return NextResponse.json({ activities: FALLBACK_ACTIVITIES, source: 'fallback' });
        }

        // Build prompt for Gemini
        const familyFilter = familyFriendly ? 'family-friendly, kid-appropriate' : '';
        const prompt = `You are a travel activity recommender. For the destination "${location}" in New Zealand, suggest 5 ${familyFilter} activities.

Return ONLY a JSON array with this exact format, no other text:
[
  {
    "id": "unique-id",
    "name": "Activity Name",
    "category": "outdoor|indoor|food|culture|adventure",
    "rating": 4.5,
    "description": "Brief 10-15 word description",
    "familyFriendly": true,
    "externalUrl": "https://example.com"
  }
]

Focus on real, actual attractions and activities in ${location}. Include accurate external URLs where possible.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 1024
                    }
                })
            }
        );

        if (!response.ok) {
            const error = await response.text();
            console.error('Gemini API error:', error);
            return NextResponse.json({ activities: FALLBACK_ACTIVITIES, source: 'fallback', error: 'API error' });
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            console.error('No text in Gemini response');
            return NextResponse.json({ activities: FALLBACK_ACTIVITIES, source: 'fallback' });
        }

        // Parse JSON from response (may be wrapped in markdown code blocks)
        let activities;
        try {
            // Remove markdown code blocks if present
            const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            activities = JSON.parse(jsonStr);

            // Add placeholder images
            activities = activities.map((a: any, i: number) => ({
                ...a,
                imageUrl: `https://images.unsplash.com/photo-${1469474968028 + i}-56623f02e42e?w=400`
            }));
        } catch (parseError) {
            console.error('Failed to parse Gemini response:', text);
            return NextResponse.json({ activities: FALLBACK_ACTIVITIES, source: 'fallback' });
        }

        return NextResponse.json({ activities, source: 'gemini' });

    } catch (error) {
        console.error('Discovery API error:', error);
        return NextResponse.json({ activities: FALLBACK_ACTIVITIES, source: 'fallback', error: 'Server error' });
    }
}
