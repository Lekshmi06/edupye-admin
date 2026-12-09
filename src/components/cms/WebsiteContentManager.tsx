import React, { useEffect, useMemo, useState } from 'react';
import {
  siteCmsService,
  resolveMediaPreviewUrl,
  type SiteContentSection,
} from '../../services/siteCms.service';
import { useToast } from '../../hooks/useToast';
import { Button } from '../common/Button';
import { Loader } from '../common/Loader';

type CategoryTabId =
  | 'global'
  | 'landing'
  | 'programs'
  | 'showcases'
  | 'shop'
  | 'tutor'
  | 'testimonials_faqs'
  | 'legal';

interface CategoryTab {
  id: CategoryTabId;
  label: string;
  icon: string;
  sectionKeys: string[];
}

const CATEGORY_TABS: CategoryTab[] = [
  { id: 'global', label: 'Global & Footer', icon: 'fa-globe', sectionKeys: ['global_settings'] },
  {
    id: 'landing',
    label: 'Landing Page',
    icon: 'fa-home',
    sectionKeys: ['landing_hero', 'landing_features', 'landing_locations', 'landing_blogs'],
  },
  { id: 'programs', label: 'Programs & Commerce', icon: 'fa-graduation-cap', sectionKeys: ['programs_catalog'] },
  {
    id: 'showcases',
    label: 'LMS / Institutions / Research',
    icon: 'fa-desktop',
    sectionKeys: ['showcase_lms', 'showcase_institutions', 'showcase_research'],
  },
  { id: 'shop', label: 'EduPye Shop', icon: 'fa-shopping-bag', sectionKeys: ['shop_products'] },
  { id: 'tutor', label: 'Be Our Tutor', icon: 'fa-chalkboard-teacher', sectionKeys: ['be_our_tutor'] },
  {
    id: 'testimonials_faqs',
    label: 'Testimonials & FAQs',
    icon: 'fa-comments',
    sectionKeys: ['landing_testimonials', 'landing_faqs'],
  },
  { id: 'legal', label: 'Legal Pages', icon: 'fa-shield-alt', sectionKeys: ['legal_policies'] },
];

export const WebsiteContentManager: React.FC = () => {
  const { showToast } = useToast();
  const [sectionsMap, setSectionsMap] = useState<Record<string, SiteContentSection>>({});
  const [activeTab, setActiveTab] = useState<CategoryTabId>('global');
  const [activeKey, setActiveKey] = useState<string>('global_settings');
  const [draftData, setDraftData] = useState<Record<string, any>>({});
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const currentTabConfig = useMemo(
    () => CATEGORY_TABS.find((t) => t.id === activeTab) || CATEGORY_TABS[0],
    [activeTab]
  );

  const loadSections = async () => {
    setLoading(true);
    try {
      const list = await siteCmsService.getAllSections();
      const map: Record<string, SiteContentSection> = {};
      list.forEach((s) => {
        map[s.sectionKey] = s;
      });
      setSectionsMap(map);
      if (map[activeKey]) {
        setDraftData(structuredClone(map[activeKey].data || {}));
        setIsPublished(map[activeKey].isPublished !== false);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to load website content', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSections();
  }, []);

  const handleSelectTab = (tab: CategoryTab) => {
    setActiveTab(tab.id);
    const firstKey = tab.sectionKeys[0];
    setActiveKey(firstKey);
    const sec = sectionsMap[firstKey];
    setDraftData(structuredClone(sec?.data || {}));
    setIsPublished(sec?.isPublished !== false);
  };

  const handleSelectSection = (key: string) => {
    setActiveKey(key);
    const sec = sectionsMap[key];
    setDraftData(structuredClone(sec?.data || {}));
    setIsPublished(sec?.isPublished !== false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await siteCmsService.updateSection(activeKey, {
        data: draftData,
        isPublished,
        label: sectionsMap[activeKey]?.label || activeKey,
      });
      setSectionsMap((prev) => ({ ...prev, [activeKey]: updated }));
      showToast(`Saved & published "${updated.label || activeKey}"!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm(`Reset "${sectionsMap[activeKey]?.label || activeKey}" back to default content?`)) {
      return;
    }
    setSaving(true);
    try {
      const reset = await siteCmsService.resetSection(activeKey);
      setSectionsMap((prev) => ({ ...prev, [activeKey]: reset }));
      setDraftData(structuredClone(reset.data || {}));
      setIsPublished(reset.isPublished !== false);
      showToast('Section reset to EduPye defaults.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Reset failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    onSuccess: (url: string) => void,
    fieldId: string
  ) => {
    if (!file) return;
    setUploadingField(fieldId);
    try {
      const url = await siteCmsService.uploadImage(file);
      onSuccess(url);
      showToast('Image uploaded! Click Save & Publish to apply.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Upload failed', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const updateField = (field: string, value: any) => {
    setDraftData((prev) => ({ ...prev, [field]: value }));
  };

  const updateArrayItem = (arrayField: string, index: number, patch: Record<string, any>) => {
    setDraftData((prev) => {
      const list = Array.isArray(prev[arrayField]) ? [...prev[arrayField]] : [];
      list[index] = { ...list[index], ...patch };
      return { ...prev, [arrayField]: list };
    });
  };

  const removeArrayItem = (arrayField: string, index: number) => {
    setDraftData((prev) => {
      const list = Array.isArray(prev[arrayField]) ? [...prev[arrayField]] : [];
      list.splice(index, 1);
      return { ...prev, [arrayField]: list };
    });
  };

  const addArrayItem = (arrayField: string, item: Record<string, any>) => {
    setDraftData((prev) => {
      const list = Array.isArray(prev[arrayField]) ? [...prev[arrayField]] : [];
      return { ...prev, [arrayField]: [...list, item] };
    });
  };

  if (loading) {
    return (
      <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
        <Loader />
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1320, margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 20,
          background: '#ffffff',
          padding: '18px 22px',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
            Website Content Manager (CMS)
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            Edit live public website copy, products, showcases, testimonials, FAQs, and legal policies.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published Live
          </label>
          <Button variant="secondary" onClick={handleReset} disabled={saving}>
            Reset to Default
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save & Publish'}
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {CATEGORY_TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab)}
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                border: active ? '1px solid #2563eb' : '1px solid #e2e8f0',
                background: active ? '#2563eb' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <i className={`fas ${tab.icon}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-section Selector if tab has multiple sections */}
      {currentTabConfig.sectionKeys.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {currentTabConfig.sectionKeys.map((key) => {
            const active = key === activeKey;
            const label = sectionsMap[key]?.label || key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectSection(key)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: active ? '1px solid #0284c7' : '1px solid #cbd5e1',
                  background: active ? '#e0f2fe' : '#f8fafc',
                  color: active ? '#0369a1' : '#475569',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Editor Body */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
            Section Key: {activeKey}
          </span>
          <h3 style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
            {sectionsMap[activeKey]?.label || activeKey}
          </h3>
        </div>

        {/* Scalar text fields (all top-level string values except image fields) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {Object.entries(draftData)
            .filter(([, v]) => typeof v === 'string')
            .map(([field, val]) => {
              const isImageField =
                field.toLowerCase().includes('image') || field.toLowerCase().includes('screenshot');
              const isLong = String(val).length > 80 || field.toLowerCase().includes('body') || field.toLowerCase().includes('subtitle');
              return (
                <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'capitalize' }}>
                    {field.replace(/([A-Z])/g, ' $1')}
                  </label>
                  {isLong ? (
                    <textarea
                      rows={3}
                      value={val as string}
                      onChange={(e) => updateField(field, e.target.value)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                        fontFamily: 'inherit',
                      }}
                    />
                  ) : (
                    <input
                      type="text"
                      value={val as string}
                      onChange={(e) => updateField(field, e.target.value)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: '1px solid #cbd5e1',
                        fontSize: 13,
                      }}
                    />
                  )}
                  {isImageField && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], (url) => updateField(field, url), field)
                        }
                      />
                      {uploadingField === field && <span style={{ fontSize: 12 }}>Uploading...</span>}
                      {val && (
                        <img
                          src={resolveMediaPreviewUrl(val as string)}
                          alt={field}
                          style={{ height: 42, width: 68, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* Array sections (products, items, steps, perks, pillars) */}
        {Object.entries(draftData)
          .filter(([, v]) => Array.isArray(v))
          .map(([arrayField, list]) => {
            const arr = list as any[];
            const isStringList = arr.length === 0 || typeof arr[0] === 'string';

            if (isStringList && arr.length > 0 && typeof arr[0] === 'string') {
              return (
                <div key={arrayField} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: 13, textTransform: 'capitalize' }}>
                      {arrayField.replace(/([A-Z])/g, ' $1')} ({arr.length})
                    </strong>
                    <Button
                      variant="secondary"
                      onClick={() => updateField(arrayField, [...arr, 'New Item'])}
                    >
                      + Add Item
                    </Button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {arr.map((str, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input
                          type="text"
                          value={str}
                          onChange={(e) => {
                            const copy = [...arr];
                            copy[idx] = e.target.value;
                            updateField(arrayField, copy);
                          }}
                          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        />
                        <button
                          type="button"
                          onClick={() => removeArrayItem(arrayField, idx)}
                          style={{ color: '#e11d48', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <div key={arrayField} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <strong style={{ fontSize: 14, color: '#0f172a', textTransform: 'capitalize' }}>
                    {arrayField.replace(/([A-Z])/g, ' $1')} ({arr.length})
                  </strong>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const template =
                        arrayField === 'products'
                          ? {
                              id: `item-${Date.now()}`,
                              name: 'New EduPye Product',
                              category: 'SmartBoard & Tutor Gear',
                              price: 999,
                              originalPrice: 1299,
                              badge: 'New',
                              rating: 4.8,
                              reviews: 10,
                              image: '',
                              shortDesc: 'Product description',
                              whoIsItFor: 'Students & tutors',
                              specs: ['Specification 1'],
                              deliveryNote: 'Ships in 24 hrs',
                              inStock: true,
                            }
                          : arr[0]
                          ? Object.fromEntries(
                              Object.keys(arr[0]).map((k) => [
                                k,
                                k === 'id' ? `item-${Date.now()}` : typeof arr[0][k] === 'number' ? 5 : '',
                              ])
                            )
                          : { id: `item-${Date.now()}`, title: 'New Item', description: '' };
                      addArrayItem(arrayField, template);
                    }}
                  >
                    + Add {arrayField === 'products' ? 'Product' : 'Entry'}
                  </Button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {arr.map((item, idx) => (
                    <div
                      key={item?.id || idx}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: 14,
                        background: '#f8fafc',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                        <strong style={{ fontSize: 13, color: '#1e293b' }}>
                          #{idx + 1} — {item?.name || item?.title || item?.question || item?.value || 'Item'}
                        </strong>
                        <button
                          type="button"
                          onClick={() => removeArrayItem(arrayField, idx)}
                          style={{
                            color: '#e11d48',
                            background: '#fff1f2',
                            border: '1px solid #fecdd3',
                            borderRadius: 8,
                            padding: '3px 10px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Remove
                        </button>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                          gap: 10,
                        }}
                      >
                        {Object.entries(item || {}).map(([k, v]) => {
                          if (k === 'id' || Array.isArray(v)) return null;
                          if (typeof v === 'boolean') {
                            return (
                              <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                                <input
                                  type="checkbox"
                                  checked={v}
                                  onChange={(e) => updateArrayItem(arrayField, idx, { [k]: e.target.checked })}
                                />
                                {k}
                              </label>
                            );
                          }
                          const isImg = k === 'image';
                          return (
                            <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <label style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>{k}</label>
                              <input
                                type={typeof v === 'number' ? 'number' : 'text'}
                                value={v as any}
                                onChange={(e) =>
                                  updateArrayItem(arrayField, idx, {
                                    [k]: typeof v === 'number' ? Number(e.target.value) : e.target.value,
                                  })
                                }
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: 8,
                                  border: '1px solid #cbd5e1',
                                  fontSize: 12,
                                  background: '#ffffff',
                                }}
                              />
                              {isImg && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                      handleImageUpload(
                                        e.target.files?.[0],
                                        (url) => updateArrayItem(arrayField, idx, { image: url }),
                                        `${arrayField}-${idx}`
                                      )
                                    }
                                  />
                                  {Boolean(v) && (
                                    <img
                                      src={resolveMediaPreviewUrl(String(v))}
                                      alt=""
                                      style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 6 }}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};
