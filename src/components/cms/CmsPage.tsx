import React, { useState } from 'react';
import { LandingContentEditor } from './LandingContentEditor';
import { WebsiteContentManager } from './WebsiteContentManager';
import { type CmsTab } from './types';

export interface CmsPageProps {
  initialTab?: CmsTab;
}

export function CmsPage({ initialTab: _initialTab = 'hero' }: CmsPageProps = {}) {
  const [mode, setMode] = useState<'website' | 'legacy'>('website');

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 24px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => setMode('website')}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: mode === 'website' ? '1px solid #2563eb' : '1px solid #cbd5e1',
              background: mode === 'website' ? '#2563eb' : '#ffffff',
              color: mode === 'website' ? '#ffffff' : '#334155',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Website Content &amp; Shop CMS
          </button>
          <button
            type="button"
            onClick={() => setMode('legacy')}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: mode === 'legacy' ? '1px solid #2563eb' : '1px solid #cbd5e1',
              background: mode === 'legacy' ? '#2563eb' : '#ffffff',
              color: mode === 'legacy' ? '#ffffff' : '#334155',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Landing Studio (Legacy)
          </button>
        </div>
      </div>

      {mode === 'website' ? <WebsiteContentManager /> : <LandingContentEditor />}
    </div>
  );
}

export default CmsPage;
