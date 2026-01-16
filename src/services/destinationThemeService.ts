import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getLocationForTheming } from './locationService';

export interface DestinationTheme {
    tripId: string;
    location: string;
    city?: string;
    country?: string;
    countryCode?: string;
    colors: {
        primary: string;
        secondary: string;
        accent: string;
        background: string;
    };
    pattern: 'waves' | 'mountains' | 'grid' | 'dots' | 'triangles' | 'none';
    motif: string;
    inspiration: string;
    generatedAt: Date;
}

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

/**
 * Generate a destination theme using AI based on the trip location
 */
export async function generateDestinationTheme(tripId: string, location: string): Promise<DestinationTheme> {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    // Get validated location data
    const geoInfo = await getLocationForTheming(location);
    const displayLocation = geoInfo
        ? `${geoInfo.city}, ${geoInfo.country}`
        : location;

    if (!apiKey) {
        console.warn('No Gemini API key found, using fallback theme');
        return createFallbackTheme(tripId, location, geoInfo?.city, geoInfo?.country, geoInfo?.countryCode);
    }

    const prompt = `You are a design assistant creating a travel app theme. Given the destination "${displayLocation}"${geoInfo ? ` (Country: ${geoInfo.country}, Code: ${geoInfo.countryCode})` : ''}, generate a cohesive color theme inspired by:
- The country's flag colors (subtly incorporated)
- Famous landmarks and natural scenery
- Local art, textiles, and cultural motifs
- The general "vibe" (tropical, alpine, urban, historic, desert, etc.)

Return ONLY valid JSON with these exact fields:
{
  "primary": "#hexcolor for main accent (buttons, highlights)",
  "secondary": "#hexcolor for secondary elements",
  "accent": "#hexcolor for special highlights",
  "background": "#hexcolor for subtle background tint (should be very light/pastel)",
  "pattern": "one of: waves, mountains, grid, dots, triangles, none",
  "motif": "single emoji representing the destination",
  "inspiration": "one sentence explaining theme choices"
}

Example for Paris, France:
{"primary":"#1E3A5F","secondary":"#D4AF37","accent":"#C9B037","background":"#F5F5F0","pattern":"grid","motif":"🗼","inspiration":"Navy and gold inspired by French elegance, the Eiffel Tower, and Parisian architecture."}`;

    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 500,
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status}`);
        }

        const data = await response.json();
        const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

        // Extract JSON from response (handle markdown code blocks)
        const jsonMatch = textContent.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('No JSON found in response');
        }

        const parsed = JSON.parse(jsonMatch[0]);

        const theme: DestinationTheme = {
            tripId,
            location,
            colors: {
                primary: parsed.primary || '#F07167',
                secondary: parsed.secondary || '#00AFB9',
                accent: parsed.accent || '#FFD166',
                background: parsed.background || '#FFFFFF',
            },
            pattern: validatePattern(parsed.pattern),
            motif: parsed.motif || '✈️',
            inspiration: parsed.inspiration || 'Theme generated for your destination.',
            generatedAt: new Date(),
        };

        return theme;
    } catch (error) {
        console.error('Failed to generate theme:', error);
        const geoInfoFallback = await getLocationForTheming(location);
        return createFallbackTheme(tripId, location, geoInfoFallback?.city, geoInfoFallback?.country, geoInfoFallback?.countryCode);
    }
}

function validatePattern(pattern: string): DestinationTheme['pattern'] {
    const valid = ['waves', 'mountains', 'grid', 'dots', 'triangles', 'none'];
    return valid.includes(pattern) ? pattern as DestinationTheme['pattern'] : 'none';
}

function createFallbackTheme(tripId: string, location: string, city?: string, country?: string, countryCode?: string): DestinationTheme {
    // Simple heuristic-based fallback
    const loc = location.toLowerCase();

    if (loc.includes('beach') || loc.includes('island') || loc.includes('bali') || loc.includes('hawaii')) {
        return {
            tripId, location, city, country, countryCode,
            colors: { primary: '#0077B6', secondary: '#90E0EF', accent: '#F4D35E', background: '#F0FAFF' },
            pattern: 'waves', motif: '🏝️',
            inspiration: 'Tropical blues and sandy yellows for your beach getaway.',
            generatedAt: new Date()
        };
    }

    if (loc.includes('mountain') || loc.includes('alps') || loc.includes('ski') || loc.includes('queenstown')) {
        return {
            tripId, location, city, country, countryCode,
            colors: { primary: '#2D6A4F', secondary: '#95D5B2', accent: '#E8F4F8', background: '#F5FAF7' },
            pattern: 'mountains', motif: '🏔️',
            inspiration: 'Alpine greens and crisp mountain air inspiration.',
            generatedAt: new Date()
        };
    }

    if (loc.includes('new york') || loc.includes('tokyo') || loc.includes('london') || loc.includes('paris')) {
        return {
            tripId, location, city, country, countryCode,
            colors: { primary: '#2B2D42', secondary: '#8D99AE', accent: '#EF476F', background: '#F8F9FA' },
            pattern: 'grid', motif: '🏙️',
            inspiration: 'Urban sophistication with bold accents.',
            generatedAt: new Date()
        };
    }

    // Default
    return {
        tripId, location, city, country, countryCode,
        colors: { primary: '#F07167', secondary: '#00AFB9', accent: '#FFD166', background: '#FFFFFF' },
        pattern: 'none', motif: '✈️',
        inspiration: 'Ready for adventure!',
        generatedAt: new Date()
    };
}

/**
 * Get or generate a destination theme for a trip
 */
export async function getOrCreateDestinationTheme(tripId: string, location: string): Promise<DestinationTheme> {
    // Check cache first
    const cacheRef = doc(db, 'trips', tripId, 'meta', 'destinationTheme');
    const cached = await getDoc(cacheRef);

    if (cached.exists()) {
        const data = cached.data() as DestinationTheme;
        // Return cached if location matches
        if (data.location === location) {
            return data;
        }
    }

    // Generate new theme
    const theme = await generateDestinationTheme(tripId, location);

    // Cache it
    await setDoc(cacheRef, theme);

    return theme;
}

/**
 * Apply a destination theme to the document
 */
export function applyDestinationTheme(theme: DestinationTheme) {
    const html = document.documentElement;

    // Set custom CSS properties
    html.style.setProperty('--color-coral', theme.colors.primary);
    html.style.setProperty('--color-teal', theme.colors.secondary);
    html.style.setProperty('--color-accent', theme.colors.accent);
    html.style.setProperty('--dest-background', theme.colors.background);

    // Set pattern attribute
    html.setAttribute('data-pattern', theme.pattern);
    html.setAttribute('data-destination-motif', theme.motif);
}

/**
 * Clear destination theme (revert to user's selected theme)
 */
export function clearDestinationTheme() {
    const html = document.documentElement;
    html.style.removeProperty('--color-coral');
    html.style.removeProperty('--color-teal');
    html.style.removeProperty('--color-accent');
    html.style.removeProperty('--dest-background');
    html.removeAttribute('data-pattern');
    html.removeAttribute('data-destination-motif');
}
