'use client';

import { Sun, Cloud, CloudRain, CloudSnow } from 'lucide-react';

interface WeatherStripProps {
    forecast: string;
    temperature?: string;
    condition?: 'sunny' | 'cloudy' | 'rainy' | 'partly_cloudy' | 'snowy';
}

export function WeatherStrip({ forecast, temperature, condition = 'sunny' }: WeatherStripProps) {
    const WeatherIcon = condition === 'sunny' ? Sun :
        condition === 'cloudy' ? Cloud :
            condition === 'snowy' ? CloudSnow :
                CloudRain;

    return (
        <div
            data-testid="weather-strip"
            className="bg-teal rounded-xl px-4 py-3 flex items-center gap-3 text-white shadow-sm"
        >
            <WeatherIcon size={24} className="text-yellow-300" />
            <span className="font-medium">{forecast}</span>
            {temperature && <span className="ml-auto font-bold">{temperature}</span>}
        </div>
    );
}
