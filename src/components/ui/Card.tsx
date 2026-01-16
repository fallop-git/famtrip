import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    variant?: 'default' | 'coral' | 'teal';
}

export function Card({ children, className = '', variant = 'default' }: CardProps) {
    const variantClasses = {
        default: 'bg-white',
        coral: 'bg-coral text-white',
        teal: 'bg-teal text-white',
    };

    return (
        <div className={`card ${variantClasses[variant]} ${className}`}>
            {children}
        </div>
    );
}

interface CardHeaderProps {
    children: React.ReactNode;
    className?: string;
}

export function CardHeader({ children, className = '' }: CardHeaderProps) {
    return (
        <div className={`font-semibold text-lg mb-2 ${className}`}>
            {children}
        </div>
    );
}

interface CardContentProps {
    children: React.ReactNode;
    className?: string;
}

export function CardContent({ children, className = '' }: CardContentProps) {
    return (
        <div className={className}>
            {children}
        </div>
    );
}
