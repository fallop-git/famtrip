'use client';

import { useEffect, useState } from 'react';
import { useTrip } from '@/contexts/TripContext';
import { getOrCreateDestinationTheme, applyDestinationTheme, clearDestinationTheme, DestinationTheme } from '@/services/destinationThemeService';

interface DestinationBackgroundProps {
    showPattern?: boolean;
}

export function DestinationBackground({ showPattern = true }: DestinationBackgroundProps) {
    const { activeTrip } = useTrip();
    const [theme, setTheme] = useState<DestinationTheme | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!activeTrip?.id || !activeTrip?.location) {
            clearDestinationTheme();
            setTheme(null);
            return;
        }

        const loadTheme = async () => {
            setIsLoading(true);
            try {
                const destinationTheme = await getOrCreateDestinationTheme(
                    activeTrip.id,
                    activeTrip.location
                );
                setTheme(destinationTheme);
                applyDestinationTheme(destinationTheme);
            } catch (error) {
                console.error('Failed to load destination theme:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadTheme();

        return () => {
            clearDestinationTheme();
        };
    }, [activeTrip?.id, activeTrip?.location]);

    if (!showPattern || !theme || theme.pattern === 'none') {
        return null;
    }

    return (
        <div
            className="destination-pattern-overlay"
            style={{
                '--pattern-color': theme.colors.primary,
            } as React.CSSProperties}
            data-pattern={theme.pattern}
        />
    );
}

export function DestinationMotif() {
    const [motif, setMotif] = useState<string | null>(null);

    useEffect(() => {
        const observer = new MutationObserver(() => {
            const html = document.documentElement;
            const m = html.getAttribute('data-destination-motif');
            setMotif(m);
        });

        observer.observe(document.documentElement, { attributes: true });

        // Initial check
        setMotif(document.documentElement.getAttribute('data-destination-motif'));

        return () => observer.disconnect();
    }, []);

    if (!motif) return null;

    return (
        <span className="destination-motif text-4xl" title="Destination motif">
            {motif}
        </span>
    );
}

export function useDestinationTheme() {
    const { activeTrip } = useTrip();
    const [theme, setTheme] = useState<DestinationTheme | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!activeTrip?.id || !activeTrip?.location) {
            setTheme(null);
            return;
        }

        const loadTheme = async () => {
            setIsLoading(true);
            try {
                const destinationTheme = await getOrCreateDestinationTheme(
                    activeTrip.id,
                    activeTrip.location
                );
                setTheme(destinationTheme);
            } catch (error) {
                console.error('Failed to load destination theme:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadTheme();
    }, [activeTrip?.id, activeTrip?.location]);

    const regenerate = async () => {
        if (!activeTrip?.id || !activeTrip?.location) return;

        setIsLoading(true);
        try {
            // Force regeneration by importing generateDestinationTheme directly
            const { generateDestinationTheme, applyDestinationTheme } = await import('@/services/destinationThemeService');
            const newTheme = await generateDestinationTheme(activeTrip.id, activeTrip.location);
            setTheme(newTheme);
            applyDestinationTheme(newTheme);
        } catch (error) {
            console.error('Failed to regenerate theme:', error);
        } finally {
            setIsLoading(false);
        }
    };

    return { theme, isLoading, regenerate };
}
