import { Flag, MapPin, X } from 'lucide-react';

const LEGEND_ITEMS = [
  { label: 'Start', swatch: 'bg-[#5CE1D1] border-[#5CE1D1]', icon: 'start' },
  { label: 'Goal', swatch: 'bg-[#9B7CFF] border-[#9B7CFF]', icon: 'end' },
  { label: 'Wall', swatch: 'bg-[#343952] border-[#424866]' },
  { label: 'Frontier', swatch: 'bg-sky-500/40 border-sky-400' },
  { label: 'Active', swatch: 'bg-amber-300 border-white' },
  { label: 'Visited', swatch: 'bg-[#9B7CFF]/35 border-[#9B7CFF]/60' },
  { label: 'Backtracked', swatch: 'bg-amber-700/50 border-amber-500/60' },
  { label: 'Path', swatch: 'bg-[#5CE1D1]/90 border-[#8BF2E5]', dot: true },
  { label: 'Weight', swatch: 'bg-amber-900/45 border-amber-500/50', text: '5' },
  { label: 'Unreachable', swatch: 'bg-rose-500/30 border-rose-400', icon: 'x' },
];

export function GridLegend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-1 py-0.5">
      {LEGEND_ITEMS.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5 text-[11px] text-[#A3A6BC]">
          <span
            className={`flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border text-[8px] font-mono ${item.swatch}`}
          >
            {item.icon === 'start' && <MapPin className="h-2.5 w-2.5 text-[#10111B]" />}
            {item.icon === 'end' && <Flag className="h-2.5 w-2.5 text-[#10111B]" />}
            {item.icon === 'x' && <X className="h-2.5 w-2.5 text-rose-200" />}
            {item.dot && <span className="h-1 w-1 rounded-full bg-[#10111B]" />}
            {item.text && <span className="text-amber-200">{item.text}</span>}
          </span>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
