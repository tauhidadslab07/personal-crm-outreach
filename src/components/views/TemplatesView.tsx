'use client';

import React, { useState } from 'react';
import { useCRMStore } from '@/lib/store';
import { CadenceStageNumber, CadenceTemplate } from '@/types/crm';
import { STAGE_TITLES } from '@/lib/date-utils';
import { interpolateTemplate, buildWhatsAppUrl } from '@/lib/whatsapp';
import {
  MessageSquareText,
  Copy,
  Check,
  Edit3,
  Save,
  RotateCcw,
  Sparkles,
  Building2,
  Code,
  Globe,
  ExternalLink,
  Plus,
  Trash2,
  Eye,
  Info,
} from 'lucide-react';

export const TemplatesView: React.FC = () => {
  const templates = useCRMStore((s) => s.templates);
  const updateTemplate = useCRMStore((s) => s.updateTemplate);
  const resetTemplatesToDefault = useCRMStore((s) => s.resetTemplatesToDefault);

  // Selected Niche Tab
  const [selectedNiche, setSelectedNiche] = useState<string>('Website Development Agency');

  // Preview Variables
  const [testCompany, setTestCompany] = useState<string>('Shellsoft');
  const [testName, setTestName] = useState<string>('Tanvir');
  const [testPhone, setTestPhone] = useState<string>('+8801700000000');
  const [showInterpolated, setShowInterpolated] = useState<boolean>(true);

  // Editing state per template ID
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter templates for currently active niche
  const activeNicheTemplates = templates
    .filter((t) => {
      if (selectedNiche === 'general') {
        return !t.niche || t.niche === 'general';
      }
      return t.niche === selectedNiche;
    })
    .sort((a, b) => a.stageNumber - b.stageNumber);

  const handleCopy = (template: CadenceTemplate) => {
    const textToCopy = showInterpolated
      ? interpolateTemplate(template.content, {
          company: testCompany || 'আপনার প্রতিষ্ঠান',
          name: testName || 'ভাইয়া',
        })
      : template.content;

    navigator.clipboard.writeText(textToCopy);
    setCopiedId(template.id);
    showToast(`✓ Copied ${STAGE_TITLES[template.stageNumber]} script to clipboard!`);
    setTimeout(() => {
      setCopiedId((curr) => (curr === template.id ? null : curr));
    }, 2500);
  };

  const handleStartEdit = (template: CadenceTemplate) => {
    setEditingTemplateId(template.id);
    setEditedContent(template.content);
  };

  const handleSaveEdit = (templateId: string) => {
    updateTemplate(templateId, editedContent);
    setEditingTemplateId(null);
    showToast('✓ Script template saved successfully!');
  };

  const handleCancelEdit = () => {
    setEditingTemplateId(null);
    setEditedContent('');
  };

  const handleTestWhatsApp = (template: CadenceTemplate) => {
    const text = interpolateTemplate(template.content, {
      company: testCompany || 'আপনার প্রতিষ্ঠান',
      name: testName || 'ভাইয়া',
    });
    const url = buildWhatsAppUrl(testPhone, text);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Are you sure you want to restore default templates for all niches (BD Agency, BD Developer, and English)? Any custom edits will be replaced.'
      )
    ) {
      resetTemplatesToDefault();
      showToast('✓ Templates successfully restored to verified defaults!');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-emerald-950/80 border border-emerald-400/40 animate-in fade-in slide-in-from-top-4">
          <Check className="h-5 w-5 shrink-0 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2.5">
            <MessageSquareText className="h-5 w-5 text-emerald-400" />
            Message Templates &amp; Scripts Engine (মেসেজ টেমপ্লেট)
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Niche-wise WhatsApp outreach scripts for 5-stage cadences. 1-click copy to clipboard, live variable preview, and customizable messages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 cursor-pointer shadow-sm"
            title="Reset to Tauhid's verified Bengali Agency and Developer scripts"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
            <span>Reset to Defaults</span>
          </button>
        </div>
      </div>

      {/* Niche Selector Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 p-2.5 sm:p-3 rounded-2xl border border-zinc-800/80">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider pl-1 mr-1">
            Target Niche:
          </span>

          {/* Website Development Agency */}
          <button
            type="button"
            onClick={() => setSelectedNiche('Website Development Agency')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              selectedNiche === 'Website Development Agency'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-950/50 ring-1 ring-cyan-400/40'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/80'
            }`}
          >
            <Building2 className="h-4 w-4 text-cyan-300" />
            <span>🏢 Web Development Agency (Bangladesh)</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 text-cyan-200">
              6 Stages
            </span>
          </button>

          {/* Website Developer */}
          <button
            type="button"
            onClick={() => setSelectedNiche('Website Developer')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              selectedNiche === 'Website Developer'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/50 ring-1 ring-emerald-400/40'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/80'
            }`}
          >
            <Code className="h-4 w-4 text-emerald-300" />
            <span>💻 Web Developer (Bangladesh)</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 text-emerald-200">
              6 Stages
            </span>
          </button>

          {/* General / English */}
          <button
            type="button"
            onClick={() => setSelectedNiche('general')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              selectedNiche === 'general'
                ? 'bg-zinc-200 text-zinc-900 shadow-sm'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/80'
            }`}
          >
            <Globe className="h-4 w-4 text-zinc-500" />
            <span>🌐 General / English Fallback</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/20 text-zinc-400">
              6 Stages
            </span>
          </button>
        </div>

        {/* Live Variable Toggle */}
        <div className="flex items-center gap-2 bg-zinc-950/60 px-3 py-1.5 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setShowInterpolated(!showInterpolated)}
            className={`text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              showInterpolated ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{showInterpolated ? 'Showing Live Values' : 'Showing Raw {company} Tags'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Variable Tester Bar */}
      <div className="bg-gradient-to-r from-zinc-900/90 to-zinc-950/90 border border-zinc-800/80 p-3 sm:p-4 rounded-2xl shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              Live Preview &amp; Copy Variables
            </h4>
          </div>
          <span className="text-[11px] text-zinc-500">
            Available tags: <code className="text-emerald-400 font-mono">&#123;company&#125;</code>, <code className="text-cyan-400 font-mono">&#123;name&#125;</code>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Company Name (&#123;company&#125;)
            </label>
            <input
              type="text"
              value={testCompany}
              onChange={(e) => setTestCompany(e.target.value)}
              placeholder="e.g. Shellsoft"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Lead / Founder Name (&#123;name&#125;)
            </label>
            <input
              type="text"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              placeholder="e.g. Tanvir"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Test Phone Number (for WhatsApp preview link)
            </label>
            <input
              type="text"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="e.g. +8801700000000"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none font-mono"
            />
          </div>
        </div>
      </div>

      {/* Stage Cards: All 6 Stages */}
      <div className="space-y-4">
        {activeNicheTemplates.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center space-y-3">
            <p className="text-xs text-zinc-400">No templates found for this niche.</p>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition-all cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          </div>
        ) : (
          activeNicheTemplates.map((template) => {
            const isEditing = editingTemplateId === template.id;
            const isCopied = copiedId === template.id;

            const renderedContent = interpolateTemplate(template.content, {
              company: testCompany || 'আপনার প্রতিষ্ঠান',
              name: testName || 'ভাইয়া',
            });

            const stageBadgeLabel =
              template.stageNumber === 0
                ? 'Email 1: মূল ইমেইল (Day 1)'
                : template.stageNumber === 1
                ? 'Email 2: Follow-up 1 (Day 4)'
                : template.stageNumber === 2
                ? 'Email 3: Follow-up 2 (Day 8)'
                : template.stageNumber === 3
                ? 'Email 4: Follow-up 3 (Day 13)'
                : template.stageNumber === 4
                ? 'Email 5: Follow-up 4 (Day 19 - Break-up)'
                : 'Follow-up 5 (Optional)';

            const cadenceIntervalText =
              template.stageNumber === 0
                ? 'Email 1: Day 1 (মূল ইমেইল/মেসেজ)'
                : template.stageNumber === 1
                ? 'Email 2 (Follow-up 1): Day 4 (৩ দিন পর)'
                : template.stageNumber === 2
                ? 'Email 3 (Follow-up 2): Day 8 (৪ দিন পর)'
                : template.stageNumber === 3
                ? 'Email 4 (Follow-up 3): Day 13 (৫ দিন পর)'
                : template.stageNumber === 4
                ? 'Email 5 (Follow-up 4): Day 19 (৬ দিন পর - Break-up Email)'
                : 'Day 26 (+7 দিন পর): Optional Follow-up 5';

            return (
              <div
                key={template.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 sm:p-5 shadow-xl space-y-3.5 transition-all hover:border-zinc-700/80 backdrop-blur"
              >
                {/* Card Header: Stage Number, Name & Cadence Day Indicator */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 text-xs font-bold flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      Stage {template.stageNumber}: {stageBadgeLabel}
                    </span>

                    <span className="text-[11px] font-mono text-zinc-400 bg-zinc-950/60 px-2 py-0.5 rounded-lg border border-zinc-800">
                      {cadenceIntervalText}
                    </span>
                  </div>

                  {/* Header Quick Buttons */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleCopy(template)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-md ${
                        isCopied
                          ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/50'
                          : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 hover:text-white'
                      }`}
                      title="Copy ready-to-paste WhatsApp message with company name replaced"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-white" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Message</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTestWhatsApp(template)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold transition-all active:scale-95 cursor-pointer"
                      title="Test send to WhatsApp"
                    >
                      <ExternalLink className="h-3 w-3 text-emerald-400" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </button>

                    {!isEditing ? (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(template)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold transition-all active:scale-95 cursor-pointer"
                        title="Edit this template"
                      >
                        <Edit3 className="h-3 w-3 text-cyan-400" />
                        <span>Edit</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(template.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all active:scale-95 cursor-pointer shadow"
                        >
                          <Save className="h-3 w-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Content Area */}
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Editing template content:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-500">Insert tag:</span>
                        <button
                          type="button"
                          onClick={() => setEditedContent((prev) => prev + '{company}')}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-mono text-[10px] cursor-pointer"
                        >
                          + &#123;company&#125;
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditedContent((prev) => prev + '{name}')}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-cyan-400 font-mono text-[10px] cursor-pointer"
                        >
                          + &#123;name&#125;
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={8}
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      className="w-full rounded-xl border border-emerald-500/50 bg-zinc-950 p-3.5 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed text-zinc-200 whitespace-pre-wrap select-text font-sans">
                    {showInterpolated ? renderedContent : template.content}
                  </div>
                )}

                {/* Card Footer: Metadata and Word Count */}
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                  <div className="flex items-center gap-2">
                    <span>
                      Length:{' '}
                      <strong className="text-zinc-400">
                        {template.content.length} chars
                      </strong>{' '}
                      (~{template.content.split(/\s+/).filter(Boolean).length} words)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(template)}
                    className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer font-semibold"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Click to Copy Ready Text</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
