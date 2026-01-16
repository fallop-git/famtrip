/**
 * Location Service - Geocoding with OpenStreetMap Nominatim (FREE, no API key)
 * 
 * Features:
 * - Validate and normalize location names
 * - Get coordinates for weather API
 * - Extract structured country/city for theming
 * - Cache results in Firestore
 * 
 * Nominatim API: https://nominatim.org/release-docs/develop/api/Search/
 */

import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface GeocodedLocation {
    query: string;              // Original search query
    displayName: string;        // Full formatted address
    city: string;               // City/town name
    country: string;            // Country name
    countryCode: string;        // ISO country code (e.g., "NZ", "FR")
    lat: number;
    lon: number;
    type: string;               // Place type (city, town, village, etc.)
    importance: number;         // Relevance score
    timezone?: string;
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const CACHE_COLLECTION = 'geocode_cache';

/**
 * Geocode a location string to coordinates and structured data
 */
export async function geocodeLocation(query: string): Promise<GeocodedLocation | null> {
    if (!query || query.trim().length < 2) return null;

    const normalizedQuery = query.trim().toLowerCase();

    // Check cache first
    const cached = await getCachedGeocode(normalizedQuery);
    if (cached) return cached;

    try {
        // Call Nominatim API
        const params = new URLSearchParams({
            q: query,
            format: 'json',
            addressdetails: '1',
            limit: '1',
            'accept-language': 'en'
        });

        const response = await fetch(`${NOMINATIM_URL}?${params}`, {
            headers: {
                'User-Agent': 'FamTrip/1.0 (family trip planner)'
            }
        });

        if (!response.ok) {
            console.error('Nominatim API error:', response.status);
            return null;
        }

        const results = await response.json();

        if (!results || results.length === 0) {
            console.warn('No geocoding results for:', query);
            return null;
        }

        const result = results[0];
        const address = result.address || {};

        const geocoded: GeocodedLocation = {
            query: normalizedQuery,
            displayName: result.display_name,
            city: address.city || address.town || address.village || address.municipality || address.county || query,
            country: address.country || 'Unknown',
            countryCode: address.country_code?.toUpperCase() || 'XX',
            lat: parseFloat(result.lat),
            lon: parseFloat(result.lon),
            type: result.type || 'unknown',
            importance: result.importance || 0.5
        };

        // Cache the result
        await cacheGeocode(normalizedQuery, geocoded);

        return geocoded;
    } catch (error) {
        console.error('Geocoding failed:', error);
        return null;
    }
}

/**
 * Get cached geocode result from Firestore
 */
async function getCachedGeocode(query: string): Promise<GeocodedLocation | null> {
    try {
        const docRef = doc(db, CACHE_COLLECTION, encodeURIComponent(query));
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data() as GeocodedLocation;
        }
    } catch (error) {
        console.error('Error reading geocode cache:', error);
    }
    return null;
}

/**
 * Cache geocode result in Firestore
 */
async function cacheGeocode(query: string, result: GeocodedLocation): Promise<void> {
    try {
        const docRef = doc(db, CACHE_COLLECTION, encodeURIComponent(query));
        await setDoc(docRef, {
            ...result,
            cachedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error caching geocode:', error);
    }
}

/**
 * Get coordinates for a location (with fallback to basic lookup)
 */
export async function getCoordinatesForLocation(location: string): Promise<{ lat: number; lon: number } | null> {
    const geocoded = await geocodeLocation(location);
    if (geocoded) {
        return { lat: geocoded.lat, lon: geocoded.lon };
    }
    return null;
}

/**
 * Validate and normalize a location name
 * Returns the official display name and corrected spelling
 */
export async function validateLocation(location: string): Promise<{
    isValid: boolean;
    normalized: string;
    city: string;
    country: string;
    countryCode: string;
} | null> {
    const geocoded = await geocodeLocation(location);
    if (!geocoded) {
        return null;
    }

    return {
        isValid: true,
        normalized: geocoded.displayName,
        city: geocoded.city,
        country: geocoded.country,
        countryCode: geocoded.countryCode
    };
}

/**
 * Get enhanced location info for theming
 */
export async function getLocationForTheming(location: string): Promise<{
    city: string;
    country: string;
    countryCode: string;
    lat: number;
    lon: number;
    fullDisplay: string;
} | null> {
    const geocoded = await geocodeLocation(location);
    if (!geocoded) return null;

    return {
        city: geocoded.city,
        country: geocoded.country,
        countryCode: geocoded.countryCode,
        lat: geocoded.lat,
        lon: geocoded.lon,
        fullDisplay: geocoded.displayName
    };
}
