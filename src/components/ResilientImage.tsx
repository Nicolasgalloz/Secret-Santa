import { useState } from 'react';
import { Gift } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Amigo Invisible de Navidad',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#F1F4F0] to-[#E5ECE6] text-[#164E32] p-8 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#164E32]/20 bg-white/80">
          <Gift className="h-6 w-6 text-[#A61C1C]" aria-hidden="true" />
        </div>
        <span className="font-display text-base font-medium text-[#13221B] text-center">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
