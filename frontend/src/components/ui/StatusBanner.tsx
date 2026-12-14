interface StatusBannerProps {
  text: string;
  tone: 'error' | 'success';
  onDismiss?: () => void;
  onRetry?: () => void;
  className?: string;
}

export function StatusBanner({
  text,
  tone,
  onDismiss,
  onRetry,
  className = '',
}: StatusBannerProps) {
  const toneClasses =
    tone === 'success'
      ? 'bg-[#EEF5F2] border-[#1B4D3E] text-[#1B4D3E]'
      : 'bg-[#FDF2F0] border-[#B43227] text-[#8F241B]';

  return (
    <div
      className={`px-3 py-2 rounded border text-xs flex items-center justify-between gap-2 ${toneClasses} ${className}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <span>{text}</span>
      <div className="flex items-center gap-2 shrink-0">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="font-mono text-xs underline opacity-90 hover:opacity-100"
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="font-mono text-xs opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
