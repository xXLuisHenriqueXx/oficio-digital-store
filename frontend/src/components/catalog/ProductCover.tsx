interface ProductCoverProps {
  title: string;
  category: string;
  creatorName: string;
  format: string;
  coverColor: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProductCover({
  title,
  category,
  creatorName,
  format,
  coverColor,
  size = 'md',
}: ProductCoverProps) {
  if (size === 'sm') {
    return (
      <div
        style={{ backgroundColor: coverColor }}
        className="w-16 h-20 rounded-lg p-2.5 flex flex-col justify-between text-[#FAF9F6] shrink-0 border border-black/10"
        aria-hidden="true"
      >
        <span className="text-[11px] leading-tight text-white/80 line-clamp-1">{category}</span>
        <span className="font-serif text-xs leading-snug line-clamp-3">{title}</span>
      </div>
    );
  }

  const paddingClass = size === 'lg' ? 'p-6 sm:p-8 min-h-[260px]' : 'p-6 min-h-[196px]';
  const titleClass = size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-xl';

  return (
    <div
      style={{ backgroundColor: coverColor }}
      className={`relative rounded-xl ${paddingClass} flex flex-col justify-between text-[#FAF9F6] border border-black/10`}
    >
      <div className="flex items-center justify-between gap-3 text-xs text-white/80">
        <span>{category}</span>
        <span className="px-2 py-0.5 rounded bg-black/15 text-white/90">{format}</span>
      </div>

      <div className="my-5">
        <p className={`font-serif ${titleClass} font-normal leading-snug tracking-[-0.01em]`}>
          {title}
        </p>
      </div>

      <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-white/80">
        <span>Por {creatorName}</span>
        <span>Edição digital</span>
      </div>
    </div>
  );
}
