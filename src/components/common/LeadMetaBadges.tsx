'use client';

import React from 'react';
import { MapPin, Mail, AtSign, Share2, ExternalLink, MessageCircle } from 'lucide-react';
import { Lead } from '@/types/crm';

interface LeadMetaBadgesProps {
  lead: Lead;
  className?: string;
}

function normalizeSocialUrl(raw: string, baseUrl: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  return `${baseUrl}/${handle}`;
}

export const LeadMetaBadges: React.FC<LeadMetaBadgesProps> = ({ lead, className = '' }) => {
  if (!lead.city && !lead.email && !lead.whatsappNumber && !lead.instagram && !lead.facebookPage) {
    return null;
  }

  const waDigits = (lead.whatsappNumber || '').replace(/[^\d]/g, '');

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {lead.whatsappNumber && (
        <a
          href={`https://api.whatsapp.com/send?phone=${waDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-950/50 border border-emerald-500/35 px-1.5 py-0.5 text-[10px] font-mono text-emerald-300 hover:bg-emerald-900/50 transition-colors"
          title={`WhatsApp: ${lead.whatsappNumber}`}
        >
          <MessageCircle className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
          <span className="truncate max-w-[120px]">{lead.whatsappNumber}</span>
        </a>
      )}

      {lead.city && (
        <span
          className="inline-flex items-center gap-1 rounded-md bg-zinc-800/90 border border-zinc-700/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300"
          title={`City: ${lead.city}`}
        >
          <MapPin className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
          <span className="truncate max-w-[110px]">{lead.city}</span>
        </span>
      )}

      {lead.email && (
        <a
          href={`mailto:${lead.email}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md bg-sky-950/40 border border-sky-500/30 px-1.5 py-0.5 text-[10px] font-mono text-sky-300 hover:bg-sky-900/40 transition-colors"
          title={lead.email}
        >
          <Mail className="h-2.5 w-2.5 text-sky-400 shrink-0" />
          <span className="truncate max-w-[150px]">{lead.email}</span>
        </a>
      )}

      {lead.instagram && (
        <a
          href={normalizeSocialUrl(lead.instagram, 'https://instagram.com')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md bg-pink-950/40 border border-pink-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-pink-300 hover:bg-pink-900/40 transition-colors"
          title={lead.instagram}
        >
          <AtSign className="h-2.5 w-2.5 text-pink-400 shrink-0" />
          <span>IG</span>
          <ExternalLink className="h-2 w-2 opacity-60" />
        </a>
      )}

      {lead.facebookPage && (
        <a
          href={normalizeSocialUrl(lead.facebookPage, 'https://facebook.com')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md bg-blue-950/40 border border-blue-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300 hover:bg-blue-900/40 transition-colors"
          title={lead.facebookPage}
        >
          <Share2 className="h-2.5 w-2.5 text-blue-400 shrink-0" />
          <span>FB</span>
          <ExternalLink className="h-2 w-2 opacity-60" />
        </a>
      )}
    </div>
  );
};
