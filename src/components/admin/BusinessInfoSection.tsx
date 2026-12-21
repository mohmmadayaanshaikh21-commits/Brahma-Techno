import { useEffect, useState } from 'react';
import { Building2, RotateCcw, Save } from 'lucide-react';
import type { EditableBusinessInfo, EditableOwnerInfo } from '../../types';
import { formatShortDate } from '../../utils/formatters';
import { normalizeIndianMobile, validateEmail, validateIndianMobile } from '../../utils/validation';

interface BusinessInfoSectionProps {
  businessInfo: EditableBusinessInfo;
  onSaveBusinessInfo: (next: EditableBusinessInfo) => { ok: boolean; error?: string };
  onResetDefaults: () => void;
}

export function BusinessInfoSection({
  businessInfo,
  onSaveBusinessInfo,
  onResetDefaults,
}: BusinessInfoSectionProps) {
  const [businessName, setBusinessName] = useState(businessInfo.businessName);
  const [businessType, setBusinessType] = useState(businessInfo.businessType);
  const [tagline, setTagline] = useState(businessInfo.tagline);
  const [email, setEmail] = useState(businessInfo.email);
  const [address, setAddress] = useState(businessInfo.address);
  const [shortLocation, setShortLocation] = useState(businessInfo.shortLocation);
  const [owners, setOwners] = useState<EditableOwnerInfo[]>(() =>
    businessInfo.owners.map((o) => ({ ...o }))
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setBusinessName(businessInfo.businessName);
    setBusinessType(businessInfo.businessType);
    setTagline(businessInfo.tagline);
    setEmail(businessInfo.email);
    setAddress(businessInfo.address);
    setShortLocation(businessInfo.shortLocation);
    setOwners(businessInfo.owners.map((o) => ({ ...o })));
  }, [businessInfo]);

  const handleOwnerChange = (
    idx: number,
    field: keyof EditableOwnerInfo,
    value: string
  ) => {
    setOwners((prev) =>
      prev.map((owner, i) => {
        if (i !== idx) return owner;
        const updated = { ...owner, [field]: value };
        if (field === 'phoneDisplay') {
          const digits = normalizeIndianMobile(value);
          if (digits.length === 10) {
            updated.whatsappNumber = `91${digits}`;
          }
        }
        return updated;
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!businessName.trim()) nextErrors.businessName = 'Business name is required.';
    const emailRes = validateEmail(email);
    if (!emailRes.valid && emailRes.error) nextErrors.email = emailRes.error;
    if (!address.trim() || address.trim().length < 15) {
      nextErrors.address = 'Complete business address is required.';
    }

    owners.forEach((owner, idx) => {
      if (!owner.displayName.trim()) {
        nextErrors[`ownerName_${idx}`] = 'Owner name is required.';
      }
      const phoneRes = validateIndianMobile(owner.phoneDisplay);
      if (!phoneRes.valid && phoneRes.error) {
        nextErrors[`ownerPhone_${idx}`] = phoneRes.error;
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaveError(null);

    const res = onSaveBusinessInfo({
      businessName: businessName.trim(),
      businessType: businessType.trim(),
      tagline: tagline.trim(),
      email: email.trim(),
      address: address.trim(),
      shortLocation: shortLocation.trim(),
      owners: owners.map((o) => ({
        ...o,
        name: o.displayName.replace(/^Mr\.\s*/i, '').trim(),
        displayName: o.displayName.trim(),
        phoneDisplay: o.phoneDisplay.trim(),
        whatsappNumber: `91${normalizeIndianMobile(o.phoneDisplay)}`,
      })),
    });

    if (!res.ok) {
      setSaveError(res.error ?? 'Failed to save business information.');
    }
  };

  const handleRestoreDefaults = () => {
    onResetDefaults();
    setConfirmReset(false);
    setErrors({});
    setSaveError(null);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0B1528] text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-[#0B1528]">
                Official Business Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage official contact details, owners, and location for {businessInfo.businessName}.
                {businessInfo.updatedAt
                  ? ` Last updated ${formatShortDate(businessInfo.updatedAt)}.`
                  : ''}
              </p>
            </div>
          </div>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
              <span className="font-medium text-slate-700">Restore official records?</span>
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="px-2.5 py-1 bg-[#0B1528] text-white font-semibold rounded cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 bg-white border border-slate-300 text-slate-700 rounded cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Official Defaults</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {saveError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Business Name <span className="text-red-600">*</span>
              </label>
              <input
                id="biz-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.businessName && (
                <p className="mt-1 text-xs text-red-600">{errors.businessName}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Official Email <span className="text-red-600">*</span>
              </label>
              <input
                id="biz-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="biz-type" className="block text-xs font-semibold text-slate-700 mb-1">
                Business Type
              </label>
              <input
                id="biz-type"
                type="text"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="biz-short-loc" className="block text-xs font-semibold text-slate-700 mb-1">
                City / Area
              </label>
              <input
                id="biz-short-loc"
                type="text"
                value={shortLocation}
                onChange={(e) => setShortLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="biz-tagline" className="block text-xs font-semibold text-slate-700 mb-1">
                Tagline
              </label>
              <input
                id="biz-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="biz-address" className="block text-xs font-semibold text-slate-700 mb-1">
                Business Address <span className="text-red-600">*</span>
              </label>
              <textarea
                id="biz-address"
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
            </div>
          </div>

          {/* Business Owners */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="text-sm font-display font-bold text-[#0B1528]">Business Owners</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {owners.map((owner, idx) => (
                <div
                  key={owner.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-500">Owner {idx + 1}</div>
                  <div>
                    <label
                      htmlFor={`owner-name-${owner.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id={`owner-name-${owner.id}`}
                      type="text"
                      value={owner.displayName}
                      onChange={(e) => handleOwnerChange(idx, 'displayName', e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    {errors[`ownerName_${idx}`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`ownerName_${idx}`]}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor={`owner-phone-${owner.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Contact &amp; WhatsApp Number
                    </label>
                    <input
                      id={`owner-phone-${owner.id}`}
                      type="tel"
                      value={owner.phoneDisplay}
                      onChange={(e) => handleOwnerChange(idx, 'phoneDisplay', e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                    />
                    {errors[`ownerPhone_${idx}`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`ownerPhone_${idx}`]}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              Saved changes are stored in this browser&apos;s storage.
            </p>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Business Information</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
