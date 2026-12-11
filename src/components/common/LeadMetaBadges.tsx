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
  if (
    !lead.city &&
    !lead.email &&
    !lead.whatsappNumber &&
    !lead.instagram &&
    !lead.facebookPage &&
    !lead.adsAudit &&
    !lead.shortReport
  ) {
    return null;
  }

  const waDigits = (lead.whatsappNumber || '').replace(/[^\d]/g, '');
  const audit = lead.adsAudit;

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

      {audit && (
        <>
          {typeof audit.loadTimeSec === 'number' && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-mono font-semibold ${
                audit.isFastUnder3s
                  ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
              }`}
              title={`Page Load Speed: ${audit.loadTimeSec}s (Target <= 3s)`}
            >
              {audit.isFastUnder3s ? '⚡' : '🐢'} {audit.loadTimeSec}s
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              audit.hasConversionTracking
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
            }`}
          >
            {audit.hasConversionTracking ? '✅ Conv. Tracking' : '❌ No Conv. Tracking'}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              audit.hasRemarketing
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
            }`}
          >
            {audit.hasRemarketing ? '✅ Remarketing' : '❌ No Remarketing'}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              audit.isMobileFriendly
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
            }`}
          >
            {audit.isMobileFriendly ? '📱 Mobile OK' : '📱 Not Mobile-Friendly'}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
              audit.isKeywordRelevant
                ? 'bg-cyan-950/40 border-cyan-500/30 text-cyan-300'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
            }`}
          >
            {audit.isKeywordRelevant ? '🎯 Relevant' : '⚠️ Low Relevance'}
          </span>
          {audit.landingPageType && (
            <span className="inline-flex items-center rounded-md bg-zinc-800/90 border border-zinc-700/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
              {audit.landingPageType === 'Dedicated Landing Page' ? '📄 Dedicated LP' : '🏠 Home Page'}
            </span>
          )}
        </>
      )}

      {lead.shortReport && (
        <p className="w-full mt-1 rounded-lg bg-zinc-900/90 border border-zinc-800 px-2 py-1 text-[10px] text-zinc-300 leading-snug">
          <span className="font-bold text-amber-300">Report:</span> {lead.shortReport}
        </p>
      )}
    </div>
  );
};
