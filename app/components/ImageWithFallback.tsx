'use client'
import { useState } from 'react';
import { mediaUrl } from '@/lib/apiClient';
import { FALLBACK_IMAGE_PATH } from '@/lib/sitePaths';

type ImageWithFallbackProps = React.ImgHTMLAttributes<HTMLImageElement> & { src?: string, alt: string };

/** Shows the fallback image when src is empty or fails to load, and recovers when src changes. */
export default function ImageWithFallback({ src, alt, onError, ...props }: ImageWithFallbackProps){
    const [failedSrc, setFailedSrc] = useState<string>();
    const shouldShowFallback = !src || src === failedSrc;

    return (
        // eslint-disable-next-line @next/next/no-img-element -- static export has no image optimizer; images come from R2
        <img
            {...props}
            alt={alt}
            src={shouldShowFallback ? FALLBACK_IMAGE_PATH : mediaUrl(src)}
            onError={(event) => {
                if (!shouldShowFallback)
                    setFailedSrc(src);
                onError?.(event);
            }}
        />
    );
}
