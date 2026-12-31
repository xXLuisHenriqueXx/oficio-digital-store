import {
  FileText,
  Figma,
  LayoutGrid,
  PlaySquare,
  Table2,
} from 'lucide-react';

type CoverKind = 'spreadsheet' | 'document' | 'workspace' | 'workshop' | 'figma';

function resolveCoverKind(format: string): CoverKind {
  const normalized = format.toLowerCase();
  if (normalized.includes('figma')) return 'figma';
  if (normalized.includes('gravação') || normalized.includes('vídeo') && normalized.includes('repositório') || normalized.includes('código')) {
    return 'workshop';
  }
  if (normalized.includes('template')) return 'workspace';
  if (normalized.includes('planilha')) return 'spreadsheet';
  return 'document';
}

function SmallKindIcon({ kind }: { kind: CoverKind }) {
  const props = { className: 'w-5 h-5 text-white', strokeWidth: 1.5 };
  switch (kind) {
    case 'figma':
      return <Figma {...props} />;
    case 'spreadsheet':
      return <Table2 {...props} />;
    case 'workspace':
      return <LayoutGrid {...props} />;
    case 'workshop':
      return <PlaySquare {...props} />;
    default:
      return <FileText {...props} />;
  }
}

function CoverWireframe({ kind }: { kind: CoverKind }) {
  switch (kind) {
    case 'figma':
      return (
        <svg viewBox="0 0 240 132" className="w-full h-full max-w-[230px]" fill="none" aria-hidden="true">
          <rect x="12" y="10" width="216" height="112" rx="8" stroke="white" strokeOpacity="0.35" strokeWidth="1.25" fill="white" fillOpacity="0.06" />
          <line x1="12" y1="30" x2="228" y2="30" stroke="white" strokeOpacity="0.25" strokeWidth="1" />
          <circle cx="24" cy="20" r="2.5" fill="white" fillOpacity="0.5" />
          <circle cx="34" cy="20" r="2.5" fill="white" fillOpacity="0.35" />
          <circle cx="44" cy="20" r="2.5" fill="white" fillOpacity="0.25" />
          <rect x="24" y="42" width="116" height="68" rx="5" stroke="white" strokeOpacity="0.4" fill="white" fillOpacity="0.08" />
          <rect x="34" y="54" width="60" height="7" rx="2" fill="white" fillOpacity="0.45" />
          <rect x="34" y="68" width="96" height="12" rx="3" stroke="white" strokeOpacity="0.3" />
          <rect x="34" y="86" width="96" height="12" rx="3" stroke="white" strokeOpacity="0.3" />
          <rect x="150" y="42" width="66" height="68" rx="5" stroke="white" strokeOpacity="0.45" fill="white" fillOpacity="0.12" />
          <rect x="160" y="54" width="38" height="7" rx="2" fill="white" fillOpacity="0.5" />
          <rect x="160" y="68" width="46" height="5" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="160" y="86" width="46" height="14" rx="4" fill="white" fillOpacity="0.55" />
        </svg>
      );
    case 'spreadsheet':
      return (
        <svg viewBox="0 0 240 132" className="w-full h-full max-w-[230px]" fill="none" aria-hidden="true">
          <rect x="16" y="14" width="208" height="104" rx="8" stroke="white" strokeOpacity="0.38" strokeWidth="1.25" fill="white" fillOpacity="0.07" />
          <rect x="16" y="14" width="208" height="22" rx="8" fill="white" fillOpacity="0.12" />
          <line x1="16" y1="36" x2="224" y2="36" stroke="white" strokeOpacity="0.3" />
          <line x1="16" y1="62" x2="224" y2="62" stroke="white" strokeOpacity="0.22" />
          <line x1="16" y1="88" x2="224" y2="88" stroke="white" strokeOpacity="0.22" />
          <line x1="94" y1="36" x2="94" y2="118" stroke="white" strokeOpacity="0.22" />
          <line x1="158" y1="36" x2="158" y2="118" stroke="white" strokeOpacity="0.22" />
          <rect x="28" y="46" width="48" height="6" rx="2" fill="white" fillOpacity="0.45" />
          <rect x="106" y="46" width="36" height="6" rx="2" fill="white" fillOpacity="0.35" />
          <rect x="170" y="46" width="40" height="6" rx="2" fill="white" fillOpacity="0.6" />
          <rect x="28" y="72" width="54" height="6" rx="2" fill="white" fillOpacity="0.35" />
          <rect x="106" y="72" width="30" height="6" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="170" y="72" width="40" height="6" rx="2" fill="white" fillOpacity="0.5" />
          <rect x="28" y="98" width="42" height="6" rx="2" fill="white" fillOpacity="0.35" />
          <rect x="170" y="98" width="40" height="6" rx="2" fill="white" fillOpacity="0.65" />
        </svg>
      );
    case 'workspace':
      return (
        <svg viewBox="0 0 240 132" className="w-full h-full max-w-[230px]" fill="none" aria-hidden="true">
          <rect x="16" y="14" width="208" height="104" rx="8" stroke="white" strokeOpacity="0.38" strokeWidth="1.25" fill="white" fillOpacity="0.06" />
          <rect x="26" y="24" width="50" height="84" rx="5" fill="white" fillOpacity="0.1" stroke="white" strokeOpacity="0.25" />
          <rect x="34" y="34" width="30" height="5" rx="2" fill="white" fillOpacity="0.5" />
          <rect x="34" y="47" width="34" height="4" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="34" y="57" width="26" height="4" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="34" y="67" width="32" height="4" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="86" y="24" width="60" height="38" rx="5" fill="white" fillOpacity="0.12" stroke="white" strokeOpacity="0.35" />
          <rect x="154" y="24" width="60" height="38" rx="5" fill="white" fillOpacity="0.12" stroke="white" strokeOpacity="0.35" />
          <rect x="86" y="70" width="128" height="38" rx="5" fill="white" fillOpacity="0.08" stroke="white" strokeOpacity="0.3" />
          <rect x="96" y="82" width="68" height="6" rx="2" fill="white" fillOpacity="0.45" />
          <rect x="96" y="94" width="102" height="5" rx="2" fill="white" fillOpacity="0.25" />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 240 132" className="w-full h-full max-w-[230px]" fill="none" aria-hidden="true">
          <rect x="14" y="14" width="126" height="104" rx="8" stroke="white" strokeOpacity="0.4" strokeWidth="1.25" fill="white" fillOpacity="0.08" />
          <circle cx="77" cy="60" r="18" fill="white" fillOpacity="0.18" stroke="white" strokeOpacity="0.55" />
          <polygon points="73,52 87,60 73,68" fill="white" fillOpacity="0.9" />
          <rect x="26" y="94" width="102" height="6" rx="3" fill="white" fillOpacity="0.2" />
          <rect x="26" y="94" width="58" height="6" rx="3" fill="white" fillOpacity="0.7" />
          <rect x="148" y="14" width="78" height="104" rx="8" stroke="white" strokeOpacity="0.35" strokeWidth="1.25" fill="white" fillOpacity="0.06" />
          <rect x="158" y="28" width="44" height="5" rx="2" fill="white" fillOpacity="0.55" />
          <rect x="158" y="42" width="56" height="4" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="166" y="52" width="42" height="4" rx="2" fill="white" fillOpacity="0.45" />
          <rect x="166" y="62" width="48" height="4" rx="2" fill="white" fillOpacity="0.3" />
          <rect x="158" y="76" width="38" height="4" rx="2" fill="white" fillOpacity="0.4" />
          <rect x="166" y="86" width="46" height="4" rx="2" fill="white" fillOpacity="0.28" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 132" className="w-full h-full max-w-[230px]" fill="none" aria-hidden="true">
          <rect x="44" y="12" width="152" height="108" rx="8" stroke="white" strokeOpacity="0.4" strokeWidth="1.25" fill="white" fillOpacity="0.08" />
          <rect x="60" y="28" width="76" height="7" rx="2" fill="white" fillOpacity="0.6" />
          <rect x="60" y="46" width="120" height="5" rx="2" fill="white" fillOpacity="0.32" />
          <rect x="60" y="58" width="108" height="5" rx="2" fill="white" fillOpacity="0.32" />
          <line x1="60" y1="74" x2="180" y2="74" stroke="white" strokeOpacity="0.2" />
          <rect x="60" y="84" width="10" height="10" rx="2.5" stroke="white" strokeOpacity="0.6" />
          <rect x="78" y="86" width="84" height="5" rx="2" fill="white" fillOpacity="0.4" />
          <rect x="60" y="100" width="10" height="10" rx="2.5" stroke="white" strokeOpacity="0.6" />
          <rect x="78" y="102" width="66" height="5" rx="2" fill="white" fillOpacity="0.4" />
        </svg>
      );
  }
}

interface ProductCoverProps {
  format: string;
  coverColor: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProductCover({ format, coverColor, size = 'md' }: ProductCoverProps) {
  const kind = resolveCoverKind(format);

  if (size === 'sm') {
    return (
      <div
        style={{ backgroundColor: coverColor }}
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-md flex items-center justify-center shrink-0 border border-black/10"
        aria-hidden="true"
      >
        <SmallKindIcon kind={kind} />
      </div>
    );
  }

  const containerClass =
    size === 'lg'
      ? 'aspect-[16/9] min-h-[240px] p-6 sm:p-8'
      : 'aspect-[16/10] p-4';

  return (
    <div
      style={{ backgroundColor: coverColor }}
      className={`relative rounded-md ${containerClass} flex items-center justify-center overflow-hidden border border-black/10`}
    >
      <CoverWireframe kind={kind} />

      <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/35 text-white text-[11px] font-medium">
        {format}
      </span>
    </div>
  );
}
