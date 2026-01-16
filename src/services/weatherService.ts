/**
 * Weather Service - Open-Meteo API (FREE, no API key required)
 * 
 * Features:
 * - Current weather and 7-day forecast from Open-Meteo
 * - Historical weather stored in Firestore when day ends
 * - Past day lookups use stored Firestore data
 * - Uses locationService for geocoding
 * 
 * Open-Meteo API: https://open-meteo.com/en/docs
 */

import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getCoordinatesForLocation } from './locationService';

export interface WeatherData {
    location: string;
    date: string;
    temp_c: number;
    temp_max?: number;
    temp_min?: number;
    condition: 'sunny' | 'cloudy' | 'rainy' | 'partly_cloudy' | 'snowy';
    description: string;
    icon: string;
    humidity?: number;
    wind_kph?: number;
}

export interface ForecastDay {
    date: string;
    maxtemp_c: number;
    mintemp_c: number;
    condition: 'sunny' | 'cloudy' | 'rainy' | 'partly_cloudy' | 'snowy';
    description: string;
    precipitation_probability?: number;
    precipitation_mm?: number;
    wind_max_kph?: number;
    uv_index?: number;
    sunrise?: string;
    sunset?: string;
}

// Map Open-Meteo WMO weather codes to our conditions
function mapWMOCode(code: number): { condition: WeatherData['condition']; description: string; icon: string } {
    // WMO Weather interpretation codes
    // https://open-meteo.com/en/docs
    if (code === 0) return { condition: 'sunny', description: 'Clear sky', icon: '☀️' };
    if (code === 1) return { condition: 'sunny', description: 'Mainly clear', icon: '🌤️' };
    if (code === 2) return { condition: 'partly_cloudy', description: 'Partly cloudy', icon: '⛅' };
    if (code === 3) return { condition: 'cloudy', description: 'Overcast', icon: '☁️' };
    if ([45, 48].includes(code)) return { condition: 'cloudy', description: 'Foggy', icon: '🌫️' };
    if ([51, 53, 55].includes(code)) return { condition: 'rainy', description: 'Drizzle', icon: '🌧️' };
    if ([56, 57].includes(code)) return { condition: 'rainy', description: 'Freezing drizzle', icon: '🌧️' };
    if ([61, 63, 65].includes(code)) return { condition: 'rainy', description: 'Rain', icon: '🌧️' };
    if ([66, 67].includes(code)) return { condition: 'rainy', description: 'Freezing rain', icon: '🌧️' };
    if ([71, 73, 75, 77].includes(code)) return { condition: 'snowy', description: 'Snow', icon: '❄️' };
    if ([80, 81, 82].includes(code)) return { condition: 'rainy', description: 'Rain showers', icon: '🌦️' };
    if ([85, 86].includes(code)) return { condition: 'snowy', description: 'Snow showers', icon: '🌨️' };
    if ([95, 96, 99].includes(code)) return { condition: 'rainy', description: 'Thunderstorm', icon: '⛈️' };
    return { condition: 'partly_cloudy', description: 'Variable', icon: '🌤️' };
}

// Get coordinates for a location using location service
async function getCoordinates(location: string): Promise<{ lat: number; lon: number } | null> {
    return await getCoordinatesForLocation(location);
}

// Store weather for a day in Firestore
export async function storeHistoricalWeather(tripId: string, date: string, weather: WeatherData): Promise<void> {
    try {
        const docId = `${tripId}_${date}`;
        await setDoc(doc(db, 'weather_history', docId), {
            ...weather,
            tripId,
            storedAt: new Date().toISOString()
        });
        console.log(`Stored historical weather for ${date}`);
    } catch (error) {
        console.error('Error storing historical weather:', error);
    }
}

// Get stored historical weather from Firestore
export async function getHistoricalWeather(tripId: string, date: string): Promise<WeatherData | null> {
    try {
        const docId = `${tripId}_${date}`;
        const docSnap = await getDoc(doc(db, 'weather_history', docId));
        if (docSnap.exists()) {
            return docSnap.data() as WeatherData;
        }
    } catch (error) {
        console.error('Error getting historical weather:', error);
    }
    return null;
}

// Get current weather from Open-Meteo
export async function getCurrentWeather(location: string): Promise<WeatherData> {
    const coords = await getCoordinates(location);

    if (!coords) {
        // Return mock data for unknown locations
        return {
            location,
            date: new Date().toISOString(),
            temp_c: 20,
            condition: 'sunny',
            description: 'Clear skies',
            icon: '☀️'
        };
    }

    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Pacific%2FAuckland`;

        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            const current = data.current;
            const weatherInfo = mapWMOCode(current.weather_code);

            return {
                location,
                date: current.time,
                temp_c: Math.round(current.temperature_2m),
                condition: weatherInfo.condition,
                description: weatherInfo.description,
                icon: weatherInfo.icon,
                humidity: current.relative_humidity_2m,
                wind_kph: Math.round(current.wind_speed_10m)
            };
        }
    } catch (error) {
        console.error('Open-Meteo API error:', error);
    }

    // Fallback
    return {
        location,
        date: new Date().toISOString(),
        temp_c: 20,
        condition: 'sunny',
        description: 'Clear skies',
        icon: '☀️'
    };
}

// Get forecast from Open-Meteo
export async function getForecast(location: string, days: number = 7): Promise<ForecastDay[]> {
    const coords = await getCoordinates(location);

    if (!coords) {
        return generateMockForecast(days);
    }

    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset&timezone=Pacific%2FAuckland&forecast_days=${days}`;

        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            const daily = data.daily;

            return daily.time.map((date: string, i: number) => {
                const weatherInfo = mapWMOCode(daily.weather_code[i]);
                return {
                    date,
                    maxtemp_c: Math.round(daily.temperature_2m_max[i]),
                    mintemp_c: Math.round(daily.temperature_2m_min[i]),
                    condition: weatherInfo.condition,
                    description: weatherInfo.description,
                    precipitation_probability: daily.precipitation_probability_max[i],
                    precipitation_mm: Math.round(daily.precipitation_sum[i] * 10) / 10,
                    wind_max_kph: Math.round(daily.wind_speed_10m_max[i]),
                    uv_index: Math.round(daily.uv_index_max[i]),
                    sunrise: daily.sunrise[i]?.split('T')[1],
                    sunset: daily.sunset[i]?.split('T')[1]
                };
            });
        }
    } catch (error) {
        console.error('Open-Meteo forecast error:', error);
    }

    return generateMockForecast(days);
}

// Get weather for a specific date (uses historical if past)
export async function getWeatherForDate(
    tripId: string,
    location: string,
    date: string
): Promise<WeatherData> {
    const targetDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);

    // If date is in the past, check Firestore first
    if (targetDate < today) {
        const historical = await getHistoricalWeather(tripId, date);
        if (historical) {
            return historical;
        }
        // No historical data, return placeholder
        return {
            location,
            date,
            temp_c: 18,
            condition: 'partly_cloudy',
            description: 'Historical data not available',
            icon: '📅'
        };
    }

    // Today or future: get from API forecast
    const forecast = await getForecast(location, 7);
    const dayForecast = forecast.find(f => f.date === date);

    if (dayForecast) {
        return {
            location,
            date,
            temp_c: Math.round((dayForecast.maxtemp_c + dayForecast.mintemp_c) / 2),
            temp_max: dayForecast.maxtemp_c,
            temp_min: dayForecast.mintemp_c,
            condition: dayForecast.condition,
            description: dayForecast.description,
            icon: mapWMOCode(0).icon // We'd need to store the code for proper icon
        };
    }

    return getCurrentWeather(location);
}

function generateMockForecast(days: number): ForecastDay[] {
    const conditions: Array<'sunny' | 'cloudy' | 'rainy' | 'partly_cloudy'> = ['sunny', 'partly_cloudy', 'sunny', 'cloudy', 'rainy', 'partly_cloudy', 'sunny'];
    const forecast: ForecastDay[] = [];

    for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const condition = conditions[i % conditions.length];
        forecast.push({
            date: date.toISOString().split('T')[0],
            maxtemp_c: 18 + Math.floor(Math.random() * 8),
            mintemp_c: 12 + Math.floor(Math.random() * 5),
            condition,
            description: condition.replace('_', ' '),
            precipitation_probability: condition === 'rainy' ? 70 : condition === 'cloudy' ? 30 : 10
        });
    }

    return forecast;
}

// Call this at end of day to archive weather (e.g., via cron or cloud function)
export async function archiveTodaysWeather(tripId: string, location: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const weather = await getCurrentWeather(location);
    weather.date = today;
    await storeHistoricalWeather(tripId, today, weather);
}
