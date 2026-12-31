import { useState } from 'react';
import { Check, Megaphone, Palette, Plus, RotateCcw, Share2, Sparkles, Trash2 } from 'lucide-react';
import type { SocialLink, StoreSettings, TrustFeature } from '../../types';
import { DEFAULT_SETTINGS } from '../../data/seedData';

interface AdminHomepageTabProps {
  settings: StoreSettings;
  onSave: (settings: StoreSettings) => void;
}

const COLOR_PRESETS: { hex: string; name: string }[] = [
  { hex: '#0a0a0a', name: 'কালো' },
  { hex: '#262626', name: 'চারকোল' },
  { hex: '#404040', name: 'গ্রাফাইট' },
  { hex: '#1d4ed8', name: 'নীল' },
  { hex: '#b91c1c', name: 'লাল' },
];

export function AdminHomepageTab({ settings, onSave }: AdminHomepageTabProps) {
  const [form, setForm] = useState<StoreSettings>({
    ...DEFAULT_SETTINGS,
    ...settings,
    trustFeatures:
      settings.trustFeatures && settings.trustFeatures.length > 0
        ? settings.trustFeatures.map((t) => ({ ...t }))
        : DEFAULT_SETTINGS.trustFeatures.map((t) => ({ ...t })),
    socialLinks:
      settings.socialLinks && settings.socialLinks.length > 0
        ? settings.socialLinks.map((s) => ({ ...s }))
        : (DEFAULT_SETTINGS.socialLinks ?? []).map((s) => ({ ...s })),
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const updateSocialLink = (id: string, patch: Partial<SocialLink>) => {
    setForm((prev) => ({
      ...prev,
      socialLinks: (prev.socialLinks ?? []).map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addSocialLink = () => {
    setForm((prev) => ({
      ...prev,
      socialLinks: [
        ...(prev.socialLinks ?? []),
        {
          id: `soc-${Date.now()}`,
          platform: 'facebook',
          label: 'নতুন লিংক',
          url: 'https://',
        },
      ],
    }));
  };

  const removeSocialLink = (id: string) => {
    setForm((prev) => ({
      ...prev,
      socialLinks: (prev.socialLinks ?? []).filter((s) => s.id !== id),
    }));
  };

  const updateTrustFeature = (index: number, patch: Partial<TrustFeature>) => {
    setForm((prev) => {
      const next = [...prev.trustFeatures];
      next[index] = { ...next[index], ...patch };
      return { ...prev, trustFeatures: next };
    });
  };

  const handleResetDefaults = () => {
    setForm((prev) => ({
      ...prev,
      announcementEnabled: DEFAULT_SETTINGS.announcementEnabled,
      announcementText: DEFAULT_SETTINGS.announcementText,
      categoriesTitle: DEFAULT_SETTINGS.categoriesTitle,
      featuredTitle: DEFAULT_SETTINGS.featuredTitle,
      featuredSubtitle: DEFAULT_SETTINGS.featuredSubtitle,
      offersTitle: DEFAULT_SETTINGS.offersTitle,
      offersSubtitle: DEFAULT_SETTINGS.offersSubtitle,
      showTrustStrip: DEFAULT_SETTINGS.showTrustStrip,
      trustFeatures: DEFAULT_SETTINGS.trustFeatures.map((t) => ({ ...t })),
      ctaBannerTitle: DEFAULT_SETTINGS.ctaBannerTitle,
      ctaBannerSubtitle: DEFAULT_SETTINGS.ctaBannerSubtitle,
      ctaBannerButton: DEFAULT_SETTINGS.ctaBannerButton,
      footerCopyright: DEFAULT_SETTINGS.footerCopyright,
      brandColor: DEFAULT_SETTINGS.brandColor,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedColor = /^#[0-9a-fA-F]{6}$/.test(form.brandColor)
      ? form.brandColor
      : DEFAULT_SETTINGS.brandColor;
    const noticeChanged =
      Boolean(form.noticeEnabled) !== Boolean(settings.noticeEnabled) ||
      (form.noticeTitle ?? '').trim() !== (settings.noticeTitle ?? '').trim() ||
      (form.noticeMessage ?? '').trim() !== (settings.noticeMessage ?? '').trim() ||
      (form.noticeImageUrl ?? '').trim() !== (settings.noticeImageUrl ?? '').trim() ||
      (form.noticeButtonText ?? '').trim() !== (settings.noticeButtonText ?? '').trim() ||
      (form.noticeButtonRoute ?? 'none') !== (settings.noticeButtonRoute ?? 'none');
    const noticeUpdatedAt = noticeChanged
      ? new Date().toISOString()
      : form.noticeUpdatedAt || settings.noticeUpdatedAt || '';

    onSave({
      ...form,
      brandColor: cleanedColor,
      announcementText: form.announcementText.trim(),
      categoriesTitle: form.categoriesTitle.trim() || DEFAULT_SETTINGS.categoriesTitle,
      featuredTitle: form.featuredTitle.trim() || DEFAULT_SETTINGS.featuredTitle,
      featuredSubtitle: form.featuredSubtitle.trim() || DEFAULT_SETTINGS.featuredSubtitle,
      offersTitle: form.offersTitle.trim() || DEFAULT_SETTINGS.offersTitle,
      offersSubtitle: form.offersSubtitle.trim() || DEFAULT_SETTINGS.offersSubtitle,
      ctaBannerTitle: form.ctaBannerTitle.trim() || DEFAULT_SETTINGS.ctaBannerTitle,
      ctaBannerSubtitle: form.ctaBannerSubtitle.trim() || DEFAULT_SETTINGS.ctaBannerSubtitle,
      ctaBannerButton: form.ctaBannerButton.trim() || DEFAULT_SETTINGS.ctaBannerButton,
      footerCopyright: form.footerCopyright.trim() || DEFAULT_SETTINGS.footerCopyright,
      drawerNote: form.drawerNote?.trim() || '',
      email: form.email?.trim() || '',
      noticeTitle: form.noticeTitle?.trim() || '',
      noticeMessage: form.noticeMessage?.trim() || '',
      noticeImageUrl: form.noticeImageUrl?.trim() || '',
      noticeButtonText: form.noticeButtonText?.trim() || '',
      noticeButtonRoute: form.noticeButtonRoute ?? 'none',
      noticeUpdatedAt,
      socialLinks: (form.socialLinks ?? [])
        .map((s) => ({ ...s, label: s.label.trim(), url: s.url.trim() }))
        .filter((s) => s.label && s.url),
    });
    setForm((prev) => ({ ...prev, noticeUpdatedAt }));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0a0a0a] flex items-center gap-2">
            <Sparkles className="w-5 h-5" style={{ color: 'var(--brand-primary)' }} />
            হোমপেজ ও ওয়েবসাইট কনটেন্ট এডিটর
          </h2>
          <p className="text-xs sm:text-sm text-[#525252]">
            ওয়েবসাইটের রঙ, ঘোষণা বার, প্রতিটি সেকশনের শিরোনাম, বিশ্বাসযোগ্যতা কার্ড, ব্যানার ও ফুটার এখান থেকে পরিবর্তন করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#d4d4d8] text-[#404040] rounded-lg hover:bg-[#f4f4f5] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          ডিফল্ট ফিরিয়ে আনুন
        </button>
      </div>

      {/* Brand Accent Color */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 font-bold text-sm text-[#0a0a0a]">
          <Palette className="w-4 h-4" style={{ color: form.brandColor }} />
          ওয়েবসাইটের মূল থিম রঙ (Brand Accent Color)
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {COLOR_PRESETS.map((preset) => {
            const active = form.brandColor.toLowerCase() === preset.hex.toLowerCase();
            return (
              <button
                key={preset.hex}
                type="button"
                onClick={() => setForm((f) => ({ ...f, brandColor: preset.hex }))}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                  active
                    ? 'border-[#0a0a0a] bg-[#f4f4f5] scale-[1.03]'
                    : 'border-[#e5e5e5] bg-white hover:border-[#d4d4d8]'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/10 flex items-center justify-center"
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="w-2.5 h-2.5 text-white" />}
                </span>
                {preset.name}
              </button>
            );
          })}

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#d4d4d8] bg-white text-xs font-medium cursor-pointer">
            <span>কাস্টম:</span>
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(form.brandColor) ? form.brandColor : '#0a0a0a'}
              onChange={(e) => setForm((f) => ({ ...f, brandColor: e.target.value }))}
              className="w-6 h-5 p-0 border-0 cursor-pointer bg-transparent"
              aria-label="কাস্টম থিম রঙ বাছাই করুন"
            />
            <span className="font-mono text-[#404040]">{form.brandColor}</span>
          </label>
        </div>
      </section>

      {/* Top Announcement Bar */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[#0a0a0a]">উপরের ঘোষণা বার (Announcement Bar)</h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#404040] cursor-pointer">
            <input
              type="checkbox"
              checked={form.announcementEnabled}
              onChange={(e) => setForm((f) => ({ ...f, announcementEnabled: e.target.checked }))}
            />
            ঘোষণা বার চালু রাখুন
          </label>
        </div>
        <input
          type="text"
          value={form.announcementText}
          onChange={(e) => setForm((f) => ({ ...f, announcementText: e.target.value }))}
          placeholder="যেমন: ১ কিমি এলাকায় মাত্র ৳২০ টাকায় হোম ডেলিভারি!"
          aria-label="ঘোষণা বারের লেখা"
          className="w-full px-3.5 py-2 text-sm border border-[#d4d4d8] rounded-lg focus:outline-none focus:border-[var(--brand-primary)]"
        />
        {form.announcementEnabled && form.announcementText && (
          <div
            className="text-white text-xs text-center py-1.5 px-3 rounded-lg font-medium truncate"
            style={{ backgroundColor: form.brandColor }}
          >
            প্রিভিউ: {form.announcementText}
          </div>
        )}
      </section>

      {/* Homepage Notice Popup */}
      <section className="bg-white border-2 border-[#0a0a0a]/15 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-sm text-[#0a0a0a] flex items-center gap-2">
              <Megaphone className="w-4 h-4" />
              হোমপেজ নোটিশ পপআপ (Homepage Notice Popup)
            </h3>
            <p className="text-xs text-[#525252]">
              চালু রাখলে গ্রাহকরা হোম পেজে ঢুকলেই একটি সুন্দর পপআপে আপনার এই নোটিশ দেখতে পাবেন।
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#d4d4d8] bg-[#fafafa] text-xs font-extrabold text-[#0a0a0a] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.noticeEnabled)}
              onChange={(e) => setForm((f) => ({ ...f, noticeEnabled: e.target.checked }))}
              className="accent-[#0a0a0a] w-4 h-4"
            />
            নোটিশ পপআপ চালু
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="hp-notice-title" className="block text-xs font-bold text-[#262626] mb-1">
              নোটিশের শিরোনাম
            </label>
            <input
              id="hp-notice-title"
              value={form.noticeTitle ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, noticeTitle: e.target.value }))}
              placeholder="যেমন: ঈদ উপলক্ষে বিশেষ ছাড় চলছে!"
              className="w-full px-3 py-2 text-sm font-bold border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-notice-msg" className="block text-xs font-bold text-[#262626] mb-1">
              নোটিশের বিস্তারিত বার্তা
            </label>
            <textarea
              id="hp-notice-msg"
              rows={3}
              value={form.noticeMessage ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, noticeMessage: e.target.value }))}
              placeholder="গ্রাহকদের জন্য জরুরি ঘোষণা বা অফারের বিস্তারিত লিখুন..."
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-notice-img" className="block text-xs font-bold text-[#262626] mb-1">
              নোটিশ ব্যানার ছবি URL (ঐচ্ছিক)
            </label>
            <input
              id="hp-notice-img"
              value={form.noticeImageUrl ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, noticeImageUrl: e.target.value }))}
              placeholder="https://example.com/notice.jpg"
              className="w-full px-3 py-2 text-sm font-mono border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-notice-btn" className="block text-xs font-bold text-[#262626] mb-1">
              বাটনের লেখা (ঐচ্ছিক)
            </label>
            <input
              id="hp-notice-btn"
              value={form.noticeButtonText ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, noticeButtonText: e.target.value }))}
              placeholder="যেমন: অফার দেখুন"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-notice-route" className="block text-xs font-bold text-[#262626] mb-1">
              বাটনে ক্লিক করলে যাবে
            </label>
            <select
              id="hp-notice-route"
              value={form.noticeButtonRoute ?? 'none'}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  noticeButtonRoute: e.target.value as StoreSettings['noticeButtonRoute'],
                }))
              }
              className="w-full px-3 py-2 text-sm font-bold border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="none">কোনো পেজ নয় (শুধু বন্ধ)</option>
              <option value="offers">অফার পেজ</option>
              <option value="products">সব পণ্য পেজ</option>
              <option value="track">অর্ডার ট্র্যাক পেজ</option>
              <option value="support">লাইভ সাপোর্ট পেজ</option>
            </select>
          </div>
        </div>

        {(form.noticeTitle || form.noticeMessage) && (
          <div className="rounded-xl border border-[#e5e5e5] bg-[#fafafa] p-3.5 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#525252]">
              লাইভ প্রিভিউ {form.noticeEnabled ? '(চালু)' : '(বন্ধ)'}
            </div>
            <div className="text-sm font-extrabold text-[#0a0a0a]">{form.noticeTitle}</div>
            <div className="text-xs font-semibold text-[#404040] whitespace-pre-line">
              {form.noticeMessage}
            </div>
          </div>
        )}
      </section>

      {/* Section Headings */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#0a0a0a]">হোমপেজের সেকশন শিরোনামসমূহ</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="hp-cat-title" className="block text-xs font-semibold text-[#404040] mb-1">
              ক্যাটাগরি সেকশন শিরোনাম
            </label>
            <input
              id="hp-cat-title"
              value={form.categoriesTitle}
              onChange={(e) => setForm((f) => ({ ...f, categoriesTitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-feat-title" className="block text-xs font-semibold text-[#404040] mb-1">
              জনপ্রিয় পণ্য শিরোনাম
            </label>
            <input
              id="hp-feat-title"
              value={form.featuredTitle}
              onChange={(e) => setForm((f) => ({ ...f, featuredTitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-feat-sub" className="block text-xs font-semibold text-[#404040] mb-1">
              জনপ্রিয় পণ্য সাবটাইটেল
            </label>
            <input
              id="hp-feat-sub"
              value={form.featuredSubtitle}
              onChange={(e) => setForm((f) => ({ ...f, featuredSubtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-offer-title" className="block text-xs font-semibold text-[#404040] mb-1">
              অফার সেকশন শিরোনাম
            </label>
            <input
              id="hp-offer-title"
              value={form.offersTitle}
              onChange={(e) => setForm((f) => ({ ...f, offersTitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-offer-sub" className="block text-xs font-semibold text-[#404040] mb-1">
              অফার সেকশন সাবটাইটেল
            </label>
            <input
              id="hp-offer-sub"
              value={form.offersSubtitle}
              onChange={(e) => setForm((f) => ({ ...f, offersSubtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* Trust Features Strip */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[#0a0a0a]">সেবার বৈশিষ্ট্য কার্ড (৩টি)</h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#404040] cursor-pointer">
            <input
              type="checkbox"
              checked={form.showTrustStrip}
              onChange={(e) => setForm((f) => ({ ...f, showTrustStrip: e.target.checked }))}
            />
            হোমপেজে দেখান
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {form.trustFeatures.slice(0, 3).map((feat, idx) => (
            <div key={idx} className="p-3.5 rounded-lg border border-[#e5e5e5] bg-[#fafafa] space-y-2">
              <div className="text-[11px] font-bold text-[#525252]">কার্ড {idx + 1}</div>
              <input
                type="text"
                value={feat.title}
                onChange={(e) => updateTrustFeature(idx, { title: e.target.value })}
                placeholder="শিরোনাম"
                aria-label={`বৈশিষ্ট্য কার্ড ${idx + 1} শিরোনাম`}
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#d4d4d8] rounded-lg"
              />
              <textarea
                rows={2}
                value={feat.description}
                onChange={(e) => updateTrustFeature(idx, { description: e.target.value })}
                placeholder="সংক্ষিপ্ত বিবরণ"
                aria-label={`বৈশিষ্ট্য কার্ড ${idx + 1} বিবরণ`}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#d4d4d8] rounded-lg"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner & Footer */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#0a0a0a]">নিচের কল-টু-অ্যাকশন ব্যানার ও ফুটার</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="hp-cta-title" className="block text-xs font-semibold text-[#404040] mb-1">
              ব্যানার শিরোনাম
            </label>
            <input
              id="hp-cta-title"
              value={form.ctaBannerTitle}
              onChange={(e) => setForm((f) => ({ ...f, ctaBannerTitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="hp-cta-btn" className="block text-xs font-semibold text-[#404040] mb-1">
              বাটনের লেখা
            </label>
            <input
              id="hp-cta-btn"
              value={form.ctaBannerButton}
              onChange={(e) => setForm((f) => ({ ...f, ctaBannerButton: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-cta-sub" className="block text-xs font-semibold text-[#404040] mb-1">
              ব্যানার বিবরণ
            </label>
            <textarea
              id="hp-cta-sub"
              rows={2}
              value={form.ctaBannerSubtitle}
              onChange={(e) => setForm((f) => ({ ...f, ctaBannerSubtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-footer-copy" className="block text-xs font-semibold text-[#404040] mb-1">
              ফুটার কপিরাইট লেখা
            </label>
            <input
              id="hp-footer-copy"
              value={form.footerCopyright}
              onChange={(e) => setForm((f) => ({ ...f, footerCopyright: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* Side Drawer & Social Media Links */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-[#0a0a0a] flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#0a0a0a]" />
              ৩-লাইন সাইড মেনু ও সোশ্যাল মিডিয়া লিংক
            </h3>
            <p className="text-xs text-[#525252]">
              সাইড মেনুর মধ্যে যে তথ্য, ইমেইল এবং Facebook, WhatsApp, YouTube ইত্যাদি লিংক দেখাবে তা এখান থেকে নিয়ন্ত্রণ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={addSocialLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0a0a0a] text-white rounded-lg hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" /> লিংক যোগ করুন
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="hp-drawer-note" className="block text-xs font-bold text-[#262626] mb-1">
              সাইড মেনু পরিচিতি নোট
            </label>
            <textarea
              id="hp-drawer-note"
              rows={2}
              value={form.drawerNote ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, drawerNote: e.target.value }))}
              placeholder="যেমন: প্রতিদিন সকাল ৭টা থেকে রাত ১১টা পর্যন্ত ১ কিমি এলাকায় দ্রুত হোম ডেলিভারি।"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-store-email" className="block text-xs font-bold text-[#262626] mb-1">
              দোকানের ইমেইল (ঐচ্ছিক)
            </label>
            <input
              id="hp-store-email"
              type="email"
              value={form.email ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="store@example.com"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {(form.socialLinks ?? []).map((link) => (
            <div
              key={link.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-lg border border-[#e5e5e5] bg-[#fafafa] items-center"
            >
              <select
                value={link.platform}
                onChange={(e) =>
                  updateSocialLink(link.id, { platform: e.target.value as SocialLink['platform'] })
                }
                aria-label="প্ল্যাটফর্ম"
                className="sm:col-span-3 px-2.5 py-2 text-xs font-bold bg-white border border-[#d4d4d8] rounded-lg"
              >
                <option value="facebook">Facebook</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="tiktok">TikTok</option>
                <option value="website">Website</option>
              </select>
              <input
                type="text"
                value={link.label}
                onChange={(e) => updateSocialLink(link.id, { label: e.target.value })}
                placeholder="লিংকের নাম (যেমন: ফেসবুক পেজ)"
                className="sm:col-span-4 px-2.5 py-2 text-xs font-bold bg-white border border-[#d4d4d8] rounded-lg"
              />
              <input
                type="url"
                value={link.url}
                onChange={(e) => updateSocialLink(link.id, { url: e.target.value })}
                placeholder="https://..."
                className="sm:col-span-4 px-2.5 py-2 text-xs font-mono bg-white border border-[#d4d4d8] rounded-lg"
              />
              <button
                type="button"
                onClick={() => removeSocialLink(link.id)}
                aria-label="লিংক মুছে ফেলুন"
                className="sm:col-span-1 p-2 rounded-lg text-[#525252] hover:bg-white hover:text-[#0a0a0a] border border-transparent hover:border-[#d4d4d8] flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-20 sm:bottom-24 z-20 flex flex-wrap items-center gap-3 bg-white/95 backdrop-blur border-2 border-[#0a0a0a]/15 rounded-xl p-3.5 shadow-md">
        <button
          type="submit"
          className="px-6 py-2.5 text-white text-sm font-semibold rounded-lg transition-transform active:scale-[0.98]"
          style={{ backgroundColor: form.brandColor }}
        >
          সব পরিবর্তন সংরক্ষণ করুন
        </button>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a0a0a] animate-fade-in">
            <Check className="w-4 h-4" /> ওয়েবসাইটে সাথে সাথে আপডেট হয়েছে!
          </span>
        )}
      </div>
    </form>
  );
}
