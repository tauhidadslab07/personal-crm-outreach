'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { SocialPost, SocialPlatform, SocialPostStatus } from '@/types/crm';
import { useCRMStore } from '@/lib/store';
import { getTodayISO } from '@/lib/date-utils';
import {
  Share2,
  Calendar,
  Clock,
  Link2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';

interface SocialPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingPost?: SocialPost;
}

const PLATFORMS: { id: SocialPlatform; name: string; color: string; bg: string; border: string }[] = [
  { id: 'linkedin', name: 'LinkedIn', color: 'text-blue-400', bg: 'bg-blue-950/40', border: 'border-blue-500/40' },
  { id: 'facebook', name: 'Facebook', color: 'text-sky-400', bg: 'bg-sky-950/40', border: 'border-sky-500/40' },
  { id: 'twitter', name: 'X / Twitter', color: 'text-zinc-200', bg: 'bg-zinc-800/60', border: 'border-zinc-700' },
  { id: 'instagram', name: 'Instagram', color: 'text-pink-400', bg: 'bg-pink-950/40', border: 'border-pink-500/40' },
  { id: 'youtube', name: 'YouTube', color: 'text-rose-400', bg: 'bg-rose-950/40', border: 'border-rose-500/40' },
  { id: 'tiktok', name: 'TikTok', color: 'text-teal-400', bg: 'bg-teal-950/40', border: 'border-teal-500/40' },
  { id: 'other', name: 'Other', color: 'text-emerald-400', bg: 'bg-zinc-800', border: 'border-zinc-700' },
];

export const SocialPostModal: React.FC<SocialPostModalProps> = ({
  isOpen,
  onClose,
  existingPost,
}) => {
  const addSocialPost = useCRMStore((s) => s.addSocialPost);
  const updateSocialPost = useCRMStore((s) => s.updateSocialPost);

  const [platform, setPlatform] = useState<SocialPlatform>('linkedin');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [scheduledDate, setScheduledDate] = useState(getTodayISO());
  const [scheduledTime, setScheduledTime] = useState('');
  const [status, setStatus] = useState<SocialPostStatus>('published');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingPost) {
      setPlatform(existingPost.platform);
      setTitle(existingPost.title);
      setContent(existingPost.content || '');
      setPostUrl(existingPost.postUrl || '');
      setScheduledDate(existingPost.scheduledDate || getTodayISO());
      setScheduledTime(existingPost.scheduledTime || '');
      setStatus(existingPost.status);
      setNotes(existingPost.notes || '');
    } else {
      setPlatform('linkedin');
      setTitle('');
      setContent('');
      setPostUrl('');
      setScheduledDate(getTodayISO());
      setScheduledTime('');
      setStatus('published');
      setNotes('');
    }
    setError(null);
  }, [existingPost, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('অনুগ্রহ করে পোস্টের টাইটেল বা টপিক লিখুন।');
      return;
    }

    if (existingPost) {
      updateSocialPost(existingPost.id, {
        platform,
        title: title.trim(),
        content: content.trim() || undefined,
        postUrl: postUrl.trim() || undefined,
        scheduledDate,
        scheduledTime: scheduledTime.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      });
    } else {
      addSocialPost({
        platform,
        title: title.trim(),
        content: content.trim() || undefined,
        postUrl: postUrl.trim() || undefined,
        scheduledDate,
        scheduledTime: scheduledTime.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existingPost ? '✏️ Edit Social Media Post' : '📢 Log Daily Social Media Post'}
      subtitle="Track your daily social media posts, content topics, and live links in your daily CRM execution report."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Platform Selection */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <Share2 className="h-3.5 w-3.5 text-emerald-400" />
            Social Media Platform *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLATFORMS.map((p) => {
              const isSelected = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                    isSelected
                      ? `${p.bg} ${p.color} ${p.border} ring-2 ring-emerald-400/40 shadow-sm`
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Post Title / Topic */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1">
            Post Title / Topic Headline *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Server-Side Tracking vs Browser Pixel Case Study"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Post Live URL */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-cyan-400" />
            Post URL / Live Link (Optional)
          </label>
          <input
            type="url"
            value={postUrl}
            onChange={(e) => setPostUrl(e.target.value)}
            placeholder="https://linkedin.com/posts/... or https://facebook.com/..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none font-mono"
          />
        </div>

        {/* Date, Time & Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" />
              Date *
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              Time (Optional)
            </label>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
              Publication Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SocialPostStatus)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none font-semibold cursor-pointer"
            >
              <option value="published">✅ Published (আজ পোস্ট হয়েছে)</option>
              <option value="scheduled">⏰ Scheduled (শিডিউল করা)</option>
              <option value="draft">📝 Draft (ড্রাফট)</option>
            </select>
          </div>
        </div>

        {/* Post Caption / Hook */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 mb-1 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-zinc-400" />
            Post Caption / Hook Notes (Optional)
          </label>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Short excerpt or key points of the post..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-lg active:scale-95 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{existingPost ? 'Save Changes' : 'Log Social Post'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
