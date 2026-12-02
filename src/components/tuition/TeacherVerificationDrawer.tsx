import React, { useState, useEffect, useCallback } from 'react';
import { tuitionAdminService } from '../../services/tuitionAdmin.service';
import { useToast } from '../../hooks/useToast';
import { Button } from '../common/Button';
import { Loader } from '../common/Loader';

interface TeacherVerificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  teacherId: string;
  onStatusUpdated?: () => void;
}

export const TeacherVerificationDrawer: React.FC<TeacherVerificationDrawerProps> = ({
  isOpen,
  onClose,
  teacherId,
  onStatusUpdated,
}) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [reviewingSection, setReviewingSection] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [activeRejectModal, setActiveRejectModal] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!teacherId) return;
    try {
      setLoading(true);
      const res = await tuitionAdminService.getTeacherProfileVerification(teacherId);
      setData(res);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load teacher verification details', 'error');
    } finally {
      setLoading(false);
    }
  }, [teacherId, showToast]);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, loadData]);

  if (!isOpen) return null;

  const handleVerifySection = async (sectionKey: string) => {
    try {
      setReviewingSection(sectionKey);
      await tuitionAdminService.reviewTeacherVerificationSection(teacherId, sectionKey, 'verified');
      showToast(`Section '${sectionKey}' marked as Verified!`, 'success');
      await loadData();
      onStatusUpdated?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to verify section', 'error');
    } finally {
      setReviewingSection(null);
    }
  };

  const handleRejectSection = async (sectionKey: string) => {
    if (!rejectionReason.trim()) {
      showToast('Please enter a rejection reason', 'warning');
      return;
    }
    try {
      setReviewingSection(sectionKey);
      await tuitionAdminService.reviewTeacherVerificationSection(
        teacherId,
        sectionKey,
        'rejected',
        rejectionReason.trim()
      );
      showToast(`Section '${sectionKey}' marked as Changes Requested.`, 'info');
      setActiveRejectModal(null);
      setRejectionReason('');
      await loadData();
      onStatusUpdated?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to reject section', 'error');
    } finally {
      setReviewingSection(null);
    }
  };

  const profile = data?.profile || {};
  const teacher = data?.teacher || {};
  const metrics = data?.metrics || {
    profileCompletionPercent: 0,
    verificationPercent: 0,
    sectionCounts: { verified: 0, pending: 0, rejected: 0, notSubmitted: 0, totalDocuments: 0 },
  };

  const sec = profile.verificationSections || {};
  const p = sec.personalDetails || {};
  const k = sec.identityKyc || {};
  const e = sec.education || {};
  const x = sec.experience || {};
  const s = sec.skills || {};
  const v = sec.introVideo || {};

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'verified':
        return (
          <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
            <i className="fas fa-check-circle" style={{ marginRight: 4 }} /> VERIFIED
          </span>
        );
      case 'pending_review':
        return (
          <span style={{ background: '#fef3c7', color: '#b45309', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
            <i className="fas fa-clock" style={{ marginRight: 4 }} /> PENDING REVIEW
          </span>
        );
      case 'rejected':
        return (
          <span style={{ background: '#fee2e2', color: '#dc2626', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
            <i className="fas fa-exclamation-triangle" style={{ marginRight: 4 }} /> CHANGES REQUESTED
          </span>
        );
      default:
        return (
          <span style={{ background: '#f1f5f9', color: '#64748b', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
            NOT SUBMITTED
          </span>
        );
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 780,
          background: '#ffffff',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 24px rgba(0,0,0,0.2)',
          animation: 'slideInRight 0.25s ease-out',
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '20px 24px',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #1e293b 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {teacher.name || profile.fullName || 'Tutor Profile Verification'}
              </h2>
              {teacher.teacherCode && (
                <span
                  style={{
                    background: '#fef3c7',
                    color: '#92400e',
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                >
                  {teacher.teacherCode}
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#93c5fd', marginTop: 4 }}>
              {teacher.email} {teacher.phone ? `• ${teacher.phone}` : ''}
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: '#ffffff',
              width: 32,
              height: 32,
              borderRadius: 8,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <i className="fas fa-times" />
          </button>
        </div>

        {/* Progress & KPI Bar */}
        <div
          style={{
            padding: '14px 24px',
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div>
              <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Profile Completed: </span>
              <strong style={{ fontSize: 13, color: '#0f172a' }}>{metrics.profileCompletionPercent}%</strong>
            </div>
            <div>
              <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Verified: </span>
              <strong style={{ fontSize: 13, color: '#16a34a' }}>{metrics.verificationPercent}%</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, fontSize: 11, fontWeight: 600 }}>
            <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: 4 }}>
              {metrics.sectionCounts?.verified || 0} Verified
            </span>
            <span style={{ background: '#fef3c7', color: '#b45309', padding: '3px 8px', borderRadius: 4 }}>
              {metrics.sectionCounts?.pending || 0} Pending
            </span>
            <span style={{ background: '#fee2e2', color: '#dc2626', padding: '3px 8px', borderRadius: 4 }}>
              {metrics.sectionCounts?.rejected || 0} Changes Needed
            </span>
          </div>
        </div>

        {/* Drawer Body - Scrollable Sections */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <Loader />
              <div style={{ marginTop: 12, color: '#64748b', fontSize: 13 }}>Loading submitted credentials & files...</div>
            </div>
          ) : (
            <>
              {/* SECTION 1: Personal & Contact */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-user-circle" style={{ color: '#2563eb', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>1. Personal & Contact Details</strong>
                  </div>
                  <div>{getStatusBadge(p.status)}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, color: '#334155', marginBottom: 12 }}>
                  <div><strong>Full Name:</strong> {p.fullName || profile.fullName || 'N/A'}</div>
                  <div><strong>Phone:</strong> {p.phone || profile.contactPhone || 'N/A'}</div>
                  <div><strong>WhatsApp:</strong> {p.whatsapp || 'N/A'}</div>
                  <div><strong>City / State:</strong> {[p.city, p.state].filter(Boolean).join(', ') || 'N/A'}</div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <strong>Languages Spoken:</strong>{' '}
                    {Array.isArray(p.languagesSpoken) && p.languagesSpoken.length > 0
                      ? p.languagesSpoken.join(', ')
                      : 'English'}
                  </div>
                </div>

                {p.bio && (
                  <div style={{ fontSize: 12, color: '#475569', background: '#f8fafc', padding: 10, borderRadius: 8, marginBottom: 12 }}>
                    <strong>Bio:</strong> {p.bio}
                  </div>
                )}

                {p.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {p.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('personalDetails');
                      setRejectionReason(p.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'personalDetails' || p.status === 'verified'}
                    onClick={() => handleVerifySection('personalDetails')}
                  >
                    {p.status === 'verified' ? '✓ Verified' : 'Verify Section'}
                  </Button>
                </div>
              </div>

              {/* SECTION 2: Identity & KYC */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-id-card" style={{ color: '#d97706', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>2. Government Identity & KYC</strong>
                  </div>
                  <div>{getStatusBadge(k.status)}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, color: '#334155', marginBottom: 12 }}>
                  <div><strong>ID Type:</strong> {k.idType || 'Aadhaar'}</div>
                  <div>
                    <strong>Document ID Number:</strong>{' '}
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>
                      {k.idNumber || 'Not Provided'}
                    </span>
                  </div>
                </div>

                {/* Uploaded Documents */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                    Uploaded ID Proof Documents ({Array.isArray(k.documentUrls) ? k.documentUrls.length : 0}):
                  </div>
                  {Array.isArray(k.documentUrls) && k.documentUrls.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {k.documentUrls.map((url: string, idx: number) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            background: '#f8fafc',
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                        >
                          <span style={{ fontFamily: 'monospace', color: '#1e40af' }}>{url}</span>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}
                          >
                            <i className="fas fa-external-link-alt" style={{ marginRight: 4 }} /> View Document
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>No ID documents attached.</div>
                  )}
                </div>

                {k.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {k.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('identityKyc');
                      setRejectionReason(k.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'identityKyc' || k.status === 'verified'}
                    onClick={() => handleVerifySection('identityKyc')}
                  >
                    {k.status === 'verified' ? '✓ Verified' : 'Verify ID & KYC'}
                  </Button>
                </div>
              </div>

              {/* SECTION 3: Education & Degrees */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-graduation-cap" style={{ color: '#9333ea', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>3. Academic Education & Degrees</strong>
                  </div>
                  <div>{getStatusBadge(e.status)}</div>
                </div>

                {Array.isArray(e.entries) && e.entries.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                    {e.entries.map((edu: any, idx: number) => (
                      <div key={idx} style={{ padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 12 }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{edu.degree}</div>
                        <div style={{ color: '#475569' }}>
                          {edu.institution} {edu.graduationYear ? `(${edu.graduationYear})` : ''} {edu.score ? `• Score: ${edu.score}` : ''}
                        </div>
                        {edu.certificateUrl && (
                          <div style={{ marginTop: 6 }}>
                            <a
                              href={edu.certificateUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'underline' }}
                            >
                              <i className="fas fa-file-pdf" style={{ marginRight: 4 }} /> View Degree Certificate
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic', marginBottom: 12 }}>
                    No academic degree entries submitted.
                  </div>
                )}

                {e.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {e.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('education');
                      setRejectionReason(e.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'education' || e.status === 'verified'}
                    onClick={() => handleVerifySection('education')}
                  >
                    {e.status === 'verified' ? '✓ Verified' : 'Verify Degrees'}
                  </Button>
                </div>
              </div>

              {/* SECTION 4: Experience */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-briefcase" style={{ color: '#059669', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>4. Teaching Experience & History</strong>
                  </div>
                  <div>{getStatusBadge(x.status)}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, color: '#334155', marginBottom: 12 }}>
                  <div><strong>Total Years:</strong> {x.totalYears ?? profile.experienceYears ?? 0} Years</div>
                  <div>
                    <strong>Grades:</strong>{' '}
                    {Array.isArray(x.gradesTaught) && x.gradesTaught.length > 0 ? x.gradesTaught.join(', ') : 'All Grades'}
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <strong>Subjects:</strong>{' '}
                    {Array.isArray(x.subjects) && x.subjects.length > 0 ? x.subjects.join(', ') : 'General Tuition'}
                  </div>
                </div>

                {Array.isArray(x.entries) && x.entries.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                    {x.entries.map((entry: any, idx: number) => (
                      <div key={idx} style={{ padding: 10, background: '#f8fafc', borderRadius: 6, fontSize: 12 }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {entry.role} at {entry.organization}
                        </div>
                        <div style={{ color: '#64748b', fontSize: 11 }}>
                          {entry.fromYear} – {entry.current ? 'Present' : entry.toYear || 'N/A'}
                        </div>
                        {entry.proofUrl && (
                          <div style={{ marginTop: 4 }}>
                            <a
                              href={entry.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#059669', fontWeight: 700, textDecoration: 'underline' }}
                            >
                              <i className="fas fa-file-alt" style={{ marginRight: 4 }} /> View Experience Proof
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {x.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {x.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('experience');
                      setRejectionReason(x.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'experience' || x.status === 'verified'}
                    onClick={() => handleVerifySection('experience')}
                  >
                    {x.status === 'verified' ? '✓ Verified' : 'Verify Experience'}
                  </Button>
                </div>
              </div>

              {/* SECTION 5: Skills & Certifications */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-award" style={{ color: '#4f46e5', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>5. Skills & Certifications</strong>
                  </div>
                  <div>{getStatusBadge(s.status)}</div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {Array.isArray(s.tags) && s.tags.length > 0 ? (
                    s.tags.map((tag: string, idx: number) => (
                      <span
                        key={idx}
                        style={{
                          background: '#e0e7ff',
                          color: '#3730a3',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>No tags provided.</span>
                  )}
                </div>

                {Array.isArray(s.certifications) && s.certifications.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                    {s.certifications.map((c: any, idx: number) => (
                      <div key={idx} style={{ padding: 8, background: '#f8fafc', borderRadius: 6, fontSize: 12 }}>
                        <strong>{c.title}</strong> by {c.issuer} {c.year ? `(${c.year})` : ''}
                        {c.certificateUrl && (
                          <div>
                            <a href={c.certificateUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#4f46e5', fontWeight: 700 }}>
                              View Certificate
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {s.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {s.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('skills');
                      setRejectionReason(s.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'skills' || s.status === 'verified'}
                    onClick={() => handleVerifySection('skills')}
                  >
                    {s.status === 'verified' ? '✓ Verified' : 'Verify Skills'}
                  </Button>
                </div>
              </div>

              {/* SECTION 6: Intro Video */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#ffffff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fas fa-video" style={{ color: '#e11d48', fontSize: 16 }} />
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>6. Tutor Intro Video & Pitch</strong>
                  </div>
                  <div>{getStatusBadge(v.status)}</div>
                </div>

                {v.videoUrl ? (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ borderRadius: 8, overflow: 'hidden', background: '#000000', maxHeight: 320, display: 'flex', justifyContent: 'center' }}>
                      <video src={v.videoUrl} controls style={{ width: '100%', maxHeight: 320, objectFit: 'contain' }} />
                    </div>
                    {v.durationNote && (
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 4, fontStyle: 'italic' }}>
                        Note: {v.durationNote}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic', marginBottom: 12 }}>
                    No introduction video submitted.
                  </div>
                )}

                {v.rejectionReason && (
                  <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: 6, marginBottom: 12 }}>
                    <strong>Rejection reason:</strong> {v.rejectionReason}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button
                    variant="outline"
                    style={{ fontSize: 11, padding: '4px 8px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => {
                      setActiveRejectModal('introVideo');
                      setRejectionReason(v.rejectionReason || '');
                    }}
                  >
                    Reject with Reason
                  </Button>
                  <Button
                    variant="primary"
                    style={{ fontSize: 11, padding: '4px 12px' }}
                    disabled={reviewingSection === 'introVideo' || v.status === 'verified'}
                    onClick={() => handleVerifySection('introVideo')}
                  >
                    {v.status === 'verified' ? '✓ Verified' : 'Verify Video'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 12, color: '#64748b' }}>
            ID: <code style={{ fontSize: 11 }}>{teacher.id || teacherId}</code>
          </span>

          <Button variant="outline" onClick={onClose} style={{ padding: '6px 14px', fontSize: 12 }}>
            Close Inspection Drawer
          </Button>
        </div>
      </div>

      {/* Modal for Rejecting with Reason */}
      {activeRejectModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 440,
              background: '#ffffff',
              borderRadius: 12,
              padding: 24,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            }}
          >
            <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              Request Changes for {activeRejectModal}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b' }}>
              Specify why this section requires revision so the tutor can correct and re-upload the necessary proof.
            </p>

            <textarea
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Document image is blurry or expired. Please upload a clear color scan."
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 12,
                outline: 'none',
                resize: 'none',
                boxSizing: 'border-box',
                marginBottom: 16,
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button
                variant="outline"
                onClick={() => {
                  setActiveRejectModal(null);
                  setRejectionReason('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                style={{ background: '#dc2626', borderColor: '#dc2626' }}
                disabled={reviewingSection !== null || !rejectionReason.trim()}
                onClick={() => handleRejectSection(activeRejectModal)}
              >
                Submit Rejection Reason
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
