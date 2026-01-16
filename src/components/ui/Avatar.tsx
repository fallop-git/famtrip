import React from 'react';
import Image from 'next/image';

interface AvatarProps {
    src?: string | null;
    alt?: string;
    emoji?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

export function Avatar({
    src,
    alt = 'Avatar',
    emoji,
    size = 'md',
    className = ''
}: AvatarProps) {
    const sizeClasses = {
        sm: 'w-8 h-8 text-lg',
        md: 'w-10 h-10 text-xl',
        lg: 'w-16 h-16 text-3xl',
        xl: 'w-24 h-24 text-5xl',
    };

    const sizePx = {
        sm: 32,
        md: 40,
        lg: 64,
        xl: 96,
    };

    return (
        <div className={`avatar ${sizeClasses[size]} ${className}`}>
            {src && (src.startsWith('http') || src.startsWith('/') || src.startsWith('data:')) ? (
                <Image
                    src={src}
                    alt={alt}
                    width={sizePx[size]}
                    height={sizePx[size]}
                    className="object-cover w-full h-full"
                />
            ) : (src && !src.startsWith('http')) ? (
                <span role="img" aria-label={alt} className="flex items-center justify-center w-full h-full">{src}</span>
            ) : emoji ? (
                <span role="img" aria-label={alt}>{emoji}</span>
            ) : (
                <span className="text-gray-400">👤</span>
            )}
        </div>
    );
}
