'use client';

import React, { useMemo } from 'react';
import { useCRMStore } from '@/lib/store';
import { ChevronDown } from 'lucide-react';

interface NicheDropdownProps {
  leadId: string;
  leadName?: string;
  currentNiche?: string;
  size?: 'sm' | 'md';
  className?: string;
  onChange?: (newNiche: string) => void;
}

export const NicheDropdown: React.FC<NicheDropdownProps> = ({
  leadId,
  currentNiche = 'Car Coating Service',
  size = 'md',
  className = '',
  onChange,
}) => {
  const updateLead = useCRMStore((s) => s.updateLead);
  const niches = useCRMStore((s) => s.niches) || [];

  const options = useMemo(() => {
    const set = new Set<string>();
    if (currentNiche && currentNiche.trim()) set.add(currentNiche.trim());
    for (const n of niches) {
      if (n.name?.trim()) set.add(n.name.trim());
    }
    set.add('Car Coating Service');
    set.add('Auto Detailing & Car Coating Studios');
    set.add('General');
    return Array.from(set);
  }, [currentNiche, niches]);

  const resolvedValue = currentNiche?.trim() || options[0] || 'Car Coating Service';
  const isCarCoating =
    resolvedValue.toLowerCase().includes('coating') ||
    resolvedValue.toLowerCase().includes('detailing');

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    updateLead(leadId, { niche: val });
    if (onChange) {
      onChange(val);
    }
  };

  const isSmall = size === 'sm';

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <select
        value={resolvedValue}
        onChange={handleChange}
        title="Select Target Niche"
        className={`appearance-none font-bold rounded-xl border transition-all cursor-pointer focus:outline-none focus:ring-1 pr-6 ${
          isSmall ? 'text-[10px] py-0.5 pl-2' : 'text-xs py-1 pl-2.5'
        } ${
          isCarCoating
            ? 'bg-amber-950/50 border-amber-500/40 text-amber-300 hover:border-amber-400 hover:bg-amber-900/40 focus:ring-amber-500'
            : 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-900/40 focus:ring-cyan-500'
        }`}
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-zinc-900 text-zinc-100 font-bold py-1">
            {opt}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute right-1.5 flex items-center text-zinc-400">
        <ChevronDown className={isSmall ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </div>
    </div>
  );
};
