
import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { HeroBanner } from '../../types';
import {
  isValidImageSource,
  validateImageFile,
} from '../../utils/images';

interface HeroBannersSectionProps {
  banners: HeroBanner[];

  onAddBanner: (
    banner: Omit<HeroBanner, 'id' | 'order' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string }>;

  onUpdateBanner: (
    id: string,
    updates: Partial<Omit<HeroBanner, 'id' | 'updatedAt'>>
  ) => Promise<{ ok: boolean; error?: string }>;

  onDeleteBanner: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;

  onReorderBanners: (
    fromIndex: number,
    toIndex: number
  ) => Promise<{ ok: boolean; error?: string }>;

  onResetBanners: () => Promise<{
    ok: boolean;
    error?: string;
  }>;
}

interface BannerDraft {
  imageUrl: string;
  eyebrow: string;
  heading: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
}

const EMPTY_DRAFT: BannerDraft = {
  imageUrl: '',
  eyebrow: '',
  heading: '',
  description: '',
  primaryButtonText: 'Shop Now',
  primaryButtonLink: '/products',
  secondaryButtonText: 'Explore Products',
  secondaryButtonLink: '/products',
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };

    reader.onerror = () => reject(new Error('Could not read file.'));

    reader.readAsDataURL(file);
  });
}

export function HeroBannersSection({
  banners,
  onAddBanner,
  onUpdateBanner,
  onDeleteBanner,
  onReorderBanners,
  onResetBanners,
}: HeroBannersSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(
    null
  );
  const [draft, setDraft] = useState<BannerDraft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(
    null
  );
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [busyBannerId, setBusyBannerId] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const isBusy =
    isSaving || busyBannerId !== null || isResetting;

  const openAdd = () => {
    if (isBusy) return;

    setEditingBannerId(null);
    setDraft(EMPTY_DRAFT);
    setFormError(null);
    setActionError(null);
    setFormOpen(true);
  };

  const openEdit = (banner: HeroBanner) => {
    if (isBusy) return;

    setEditingBannerId(banner.id);

    setDraft({
      imageUrl: banner.imageUrl,
      eyebrow: banner.eyebrow ?? '',
      heading: banner.heading,
      description: banner.description,
      primaryButtonText: banner.primaryButtonText,
      primaryButtonLink: banner.primaryButtonLink,
      secondaryButtonText: banner.secondaryButtonText ?? '',
      secondaryButtonLink: banner.secondaryButtonLink ?? '',
    });

    setFormError(null);
    setActionError(null);
    setFormOpen(true);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file || isSaving) return;

    const check = validateImageFile(file);

    if (!check.valid) {
      setFormError(check.error ?? 'Invalid image file.');
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);

      setDraft((prev) => ({
        ...prev,
        imageUrl: dataUrl,
      }));

      setFormError(null);
    } catch {
      setFormError('Could not read the selected image file.');
    }
  };

  // ADD OR UPDATE BANNER
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isBusy) return;

    const imageUrl = draft.imageUrl.trim();
    const heading = draft.heading.trim();
    const description = draft.description.trim();

    const primaryButtonText =
      draft.primaryButtonText.trim() || 'Shop Now';

    const primaryButtonLink =
      draft.primaryButtonLink.trim() || '/products';

    if (!imageUrl || !isValidImageSource(imageUrl)) {
      setFormError(
        'Please upload a banner image or provide a valid image URL.'
      );
      return;
    }

    if (heading.length < 3) {
      setFormError('Banner heading must be at least 3 characters.');
      return;
    }

    if (description.length < 6) {
      setFormError(
        'Banner description must be at least 6 characters.'
      );
      return;
    }

    const payload = {
      imageUrl,
      eyebrow: draft.eyebrow.trim() || undefined,
      heading,
      description,
      primaryButtonText,
      primaryButtonLink,
      secondaryButtonText:
        draft.secondaryButtonText.trim() || undefined,
      secondaryButtonLink:
        draft.secondaryButtonLink.trim() || undefined,
    };

    setIsSaving(true);
    setFormError(null);
    setActionError(null);

    try {
      const result = editingBannerId
        ? await onUpdateBanner(editingBannerId, payload)
        : await onAddBanner(payload);

      if (!result.ok) {
        setFormError(
          result.error ?? 'Failed to save hero banner.'
        );
        return;
      }

      setFormOpen(false);
      setEditingBannerId(null);
      setDraft(EMPTY_DRAFT);
      setFormError(null);
    } catch {
      setFormError(
        'Something went wrong while saving the banner. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // DELETE BANNER
  const handleDelete = async (bannerId: string) => {
    if (isBusy) return;

    setBusyBannerId(bannerId);
    setActionError(null);

    try {
      const result = await onDeleteBanner(bannerId);

      if (!result.ok) {
        setActionError(
          result.error ?? 'Failed to delete hero banner.'
        );
        return;
      }

      setConfirmDeleteId(null);
    } catch {
      setActionError(
        'Something went wrong while deleting the banner.'
      );
    } finally {
      setBusyBannerId(null);
    }
  };

  // REORDER BANNERS
  const handleReorder = async (
    fromIndex: number,
    toIndex: number
  ) => {
    if (isBusy) return;

    setBusyBannerId('reordering');
    setActionError(null);

    try {
      const result = await onReorderBanners(fromIndex, toIndex);

      if (!result.ok) {
        setActionError(
          result.error ?? 'Failed to reorder hero banners.'
        );
      }
    } catch {
      setActionError(
        'Something went wrong while reordering banners.'
      );
    } finally {
      setBusyBannerId(null);
    }
  };

  // RESTORE DEFAULT BANNERS
  const handleReset = async () => {
    if (isBusy) return;

    setIsResetting(true);
    setActionError(null);

    try {
      const result = await onResetBanners();

      if (!result.ok) {
        setActionError(
          result.error ?? 'Failed to restore default banners.'
        );
        return;
      }

      setConfirmResetOpen(false);
    } catch {
      setActionError(
        'Something went wrong while restoring default banners.'
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <section className="space-y-5 bt-admin-fade">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">
            Manage homepage hero slider banners, display order,
            call-to-action text, and target links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmResetOpen ? (
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-xs">
              <span className="text-amber-900 font-medium">
                Restore default banners?
              </span>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleReset()}
                className="px-2 py-1 bg-amber-700 text-white font-semibold rounded cursor-pointer disabled:opacity-50"
              >
                {isResetting ? 'Restoring...' : 'Confirm'}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmResetOpen(false)}
                className="px-2 py-1 bg-white border border-slate-300 text-slate-700 rounded cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setActionError(null);
                setConfirmResetOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <RotateCcw
                className="w-3.5 h-3.5"
                aria-hidden="true"
              />
              <span>Restore Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={openAdd}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Hero Banner</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
        >
          <div className="flex items-start justify-between gap-3">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className="font-semibold hover:text-red-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* BANNER ADD / EDIT FORM */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5 shadow-sm bt-modal-enter"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              {editingBannerId
                ? 'Edit Hero Banner'
                : 'Add New Hero Banner'}
            </h2>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => setFormOpen(false)}
              aria-label="Close banner form"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="aspect-[16/10] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                {draft.imageUrl ? (
                  <img
                    src={draft.imageUrl}
                    alt="Hero banner preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-400 p-4 space-y-1">
                    <ImagePlus
                      className="w-7 h-7 mx-auto"
                      aria-hidden="true"
                    />
                    <div className="text-xs">Banner preview</div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1528] bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
                  <Upload
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  />
                  <span>Upload Banner Image</span>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={isSaving}
                    onChange={(e) => void handleUploadImage(e)}
                    className="sr-only"
                  />
                </label>

                <span className="text-[11px] text-slate-500">
                  JPG, PNG, WebP or GIF (max 1.2 MB)
                </span>
              </div>

              <input
                type="text"
                value={draft.imageUrl}
                disabled={isSaving}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    imageUrl: e.target.value,
                  }))
                }
                placeholder="Or paste image URL / path..."
                aria-label="Hero banner image URL"
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Eyebrow Label{' '}
                  <span className="text-slate-400 font-normal">
                    (Optional)
                  </span>
                </label>

                <input
                  type="text"
                  value={draft.eyebrow}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      eyebrow: e.target.value,
                    }))
                  }
                  placeholder="e.g. Mulund West, Mumbai"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Heading <span className="text-red-600">*</span>
                </label>

                <input
                  type="text"
                  value={draft.heading}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      heading: e.target.value,
                    }))
                  }
                  placeholder="e.g. Quality Computing Solutions for Every Need."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description <span className="text-red-600">*</span>
                </label>

                <textarea
                  rows={2}
                  value={draft.description}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Short supporting message for this hero slide..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Button Text
                </label>

                <input
                  type="text"
                  value={draft.primaryButtonText}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      primaryButtonText: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Button Link
                </label>

                <input
                  type="text"
                  value={draft.primaryButtonLink}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      primaryButtonLink: e.target.value,
                    }))
                  }
                  placeholder="/products"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Secondary Button Text
                </label>

                <input
                  type="text"
                  value={draft.secondaryButtonText}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secondaryButtonText: e.target.value,
                    }))
                  }
                  placeholder="Explore Products"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Secondary Button Link
                </label>

                <input
                  type="text"
                  value={draft.secondaryButtonLink}
                  disabled={isSaving}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secondaryButtonLink: e.target.value,
                    }))
                  }
                  placeholder="/products?category=Laptops"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {isSaving
                ? 'Saving...'
                : editingBannerId
                  ? 'Save Banner Changes'
                  : 'Add Banner'}
            </button>
          </div>
        </form>
      )}

      {/* BANNERS LIST */}
      <div className="space-y-3">
        {banners.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm text-slate-600">
              No hero banners configured.
            </p>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer disabled:opacity-50"
            >
              {isResetting
                ? 'Restoring...'
                : 'Restore default hero banners'}
            </button>
          </div>
        ) : (
          banners.map((banner, idx) => (
            <div
              key={banner.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center"
            >
              <div className="w-full md:w-44 aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative">
                <img
                  src={banner.imageUrl}
                  alt={banner.heading}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />

                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#0B1528]/85 text-white rounded">
                  Slide #{idx + 1}
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                {banner.eyebrow && (
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    {banner.eyebrow}
                  </div>
                )}

                <h3 className="text-base font-display font-bold text-[#0B1528] leading-snug">
                  {banner.heading}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                  {banner.description}
                </p>

                <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-mono text-slate-500">
                  <span>
                    CTA 1:{' '}
                    <strong className="text-slate-700">
                      {banner.primaryButtonText}
                    </strong>{' '}
                    → {banner.primaryButtonLink}
                  </span>

                  {banner.secondaryButtonText && (
                    <span>
                      CTA 2:{' '}
                      <strong className="text-slate-700">
                        {banner.secondaryButtonText}
                      </strong>{' '}
                      → {banner.secondaryButtonLink || '/products'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                <button
                  type="button"
                  disabled={
                    idx === 0 || isBusy
                  }
                  onClick={() =>
                    void handleReorder(idx, idx - 1)
                  }
                  aria-label={`Move banner ${idx + 1} up`}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={
                    idx === banners.length - 1 || isBusy
                  }
                  onClick={() =>
                    void handleReorder(idx, idx + 1)
                  }
                  aria-label={`Move banner ${idx + 1} down`}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => openEdit(banner)}
                  aria-label={`Edit banner ${idx + 1}`}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2563EB] hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                {confirmDeleteId === banner.id ? (
                  <div className="inline-flex items-center gap-1 ml-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(banner.id)}
                      className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer disabled:opacity-50"
                    >
                      {busyBannerId === banner.id
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={
                      banners.length <= 1 || isBusy
                    }
                    onClick={() => {
                      setActionError(null);
                      setConfirmDeleteId(banner.id);
                    }}
                    aria-label={`Delete banner ${idx + 1}`}
                    title={
                      banners.length <= 1
                        ? 'At least one hero banner must remain'
                        : 'Delete banner'
                    }
                    className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
