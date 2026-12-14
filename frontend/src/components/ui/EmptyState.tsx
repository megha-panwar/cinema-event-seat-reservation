interface EmptyStateProps {
  title: string;
  description: string;
  className?: string;
}

export function EmptyState({ title, description, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`py-6 px-4 text-center border border-dashed border-[#D8D1C4] rounded bg-[#F5F2EB]/60 ${className}`}
    >
      <p className="text-xs font-medium text-[#181614]">{title}</p>
      <p className="text-xs text-[#635E55] mt-1">{description}</p>
    </div>
  );
}
