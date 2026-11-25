import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  value: string;
  ariaLabel: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
  onCopySuccess?: () => void;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  ariaLabel,
  label,
  copiedLabel = 'Copied',
  failedLabel = 'Copy failed',
  className = '',
  size = 'sm',
  onCopySuccess,
}) => {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const announce = (msg: string) => {
    const uniqueMsg = msg === lastAnnouncementRef.current ? `${msg}\u00A0` : msg;
    lastAnnouncementRef.current = uniqueMsg;
    setAnnouncement('');
    window.requestAnimationFrame(() => setAnnouncement(uniqueMsg));
  };

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!value) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);

    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
      announce(copiedLabel);
      onCopySuccess?.();
    } catch {
      setStatus('failed');
      announce(failedLabel);
    }

    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      setAnnouncement('');
    }, 2000);
  };

  const sizeClasses = size === 'md'
    ? 'min-h-9 min-w-9 px-3 py-1.5 text-xs'
    : 'min-h-8 min-w-8 px-2.5 py-1 text-xs';

  return (
    <span className="copy-control-wrap relative inline-flex items-center">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label ? undefined : ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`copy-button inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b62c4] focus-visible:ring-offset-1 ${
          status === 'copied'
            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
            : status === 'failed'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-[#dce3f2] bg-white text-[#465477] hover:border-[#3b62c4] hover:bg-[#f4f6fd] hover:text-[#14214a]'
        } ${sizeClasses} ${className}`}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        {label && (
          <span>
            {status === 'copied' ? copiedLabel : status === 'failed' ? failedLabel : label}
          </span>
        )}
      </button>
      <span
        role="status"
        className={
          label
            ? 'sr-only'
            : `copy-status-tip pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#14214a] px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm transition-opacity duration-150 ${
                status === 'idle' ? 'opacity-0' : 'opacity-100'
              }`
        }
      >
        {announcement}
      </span>
    </span>
  );
};
