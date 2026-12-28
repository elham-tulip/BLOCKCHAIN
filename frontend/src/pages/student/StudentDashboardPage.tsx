import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CATEGORY_LABELS, type CampaignCategory } from '../../types/campaign';
import type {
  CampaignDocumentRow,
  CampaignRow,
  NotificationRow,
  StudentApplicationRow,
} from '../../types/database';
import {
  createStudentApplication,
  deletePrivateDocument,
  getPrivateDocumentSignedUrl,
  listMyApplications,
  listMyCampaigns,
  listMyDocuments,
  listMyNotifications,
  markNotificationRead,
  updateStudentApplication,
  uploadPrivateApplicationDocument,
  validateSupportingDocument,
} from '../../lib/services/studentService';
import { formatEtb, getStatusLabel } from '../../lib/format';
import { formatEthAmount } from '../../lib/blockchain/give2learnService';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function StudentDashboardPage() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState<StudentApplicationRow[]>([]);
  const [documents, setDocuments] = useState<CampaignDocumentRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Application form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CampaignCategory>('education_materials');
  const [university, setUniversity] = useState(profile?.university ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [circumstances, setCircumstances] = useState('');
  const [targetEtb, setTargetEtb] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingForApp, setUploadingForApp] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const [apps, docs, camps, notifs] = await Promise.all([
        listMyApplications(profile.id),
        listMyDocuments(profile.id),
        listMyCampaigns(profile.id),
        listMyNotifications(profile.id),
      ]);
      setApplications(apps);
      setDocuments(docs);
      setCampaigns(camps);
      setNotifications(notifs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student data.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('education_materials');
    setUniversity(profile?.university ?? '');
    setDepartment(profile?.department ?? '');
    setCircumstances('');
    setTargetEtb('');
  };

  const handleEdit = (app: StudentApplicationRow) => {
    setEditingId(app.id);
    setTitle(app.title);
    setCategory(app.category);
    setUniversity(app.university);
    setDepartment(app.department ?? '');
    setCircumstances(app.circumstances);
    setTargetEtb(String(app.target_etb));
    setError(null);
    setSuccess(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitApplication = async (e: FormEvent, submitNow: boolean) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setSuccess(null);

    const parsedTarget = Number(targetEtb);
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setError('Enter a valid fundraising target in ETB.');
      return;
    }

    if (circumstances.trim().length < 20) {
      setError('Please describe your circumstances in at least 20 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateStudentApplication(editingId, {
          title,
          category,
          university,
          department,
          circumstances,
          targetEtb: parsedTarget,
          resubmit: submitNow,
        });
        setSuccess(
          submitNow
            ? 'Application updated and resubmitted for administrator review.'
            : 'Application draft saved.',
        );
      } else {
        await createStudentApplication({
          studentId: profile.id,
          title,
          category,
          university,
          department,
          circumstances,
          targetEtb: parsedTarget,
          submitNow,
        });
        setSuccess(
          submitNow
            ? 'Application submitted for administrator review. You can now upload supporting documents below.'
            : 'Draft saved. Add supporting documents before submitting.',
        );
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save application.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (applicationId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !profile) return;

    const validationError = validateSupportingDocument(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSuccess(null);
    setUploadingForApp(applicationId);
    try {
      await uploadPrivateApplicationDocument({
        ownerId: profile.id,
        applicationId,
        file,
      });
      setSuccess(`Uploaded "${file.name}" securely to private storage.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploadingForApp(null);
    }
  };

  const handleOpenDocument = async (doc: CampaignDocumentRow) => {
    setError(null);
    try {
      const url = await getPrivateDocumentSignedUrl(doc.storage_path, 120);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open document.');
    }
  };

  const handleDeleteDocument = async (doc: CampaignDocumentRow) => {
    setError(null);
    setSuccess(null);
    try {
      await deletePrivateDocument(doc);
      setSuccess(`Removed "${doc.original_filename}".`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete document.');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
    } catch {
      // Non-fatal
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="py-10 sm:py-14">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-4 border-b border-beige pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Student Portal</p>
              <Badge tone="sage">Private Workspace</Badge>
            </div>
            <h1 className="section-heading mt-2">
              Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}
            </h1>
            <p className="mt-2 text-sm text-charcoal-muted">
              Submit assistance requests, upload private supporting documents, and track
              administrator reviews. Documents are never stored on the blockchain.
            </p>
          </div>
          <Link to="/campaigns" className="btn-secondary shrink-0">
            Browse Public Campaigns
          </Link>
        </div>

        <NoticeBanner tone="sage" title="Privacy Guarantee" className="mt-6">
          Files uploaded here go into the private <strong>student-documents</strong> bucket
          protected by Row Level Security. Only you and authorized administrators can access
          them via short-lived signed URLs (PDF, JPEG, PNG, WebP — max 10 MB).
        </NoticeBanner>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-gold/60 bg-gold-soft px-4 py-3 text-sm text-charcoal"
          >
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-center gap-2 rounded-md border border-sage-border bg-sage-soft px-4 py-3 text-sm text-forest-dark">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Application Form */}
          <section className="lg:col-span-5">
            <div className="surface-card p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-charcoal">
                  {editingId ? 'Update Application' : 'New Assistance Application'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-medium text-forest hover:underline"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <form onSubmit={(e) => void handleSubmitApplication(e, true)} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="app-title" className="block text-sm font-medium text-charcoal">
                    Request title
                  </label>
                  <input
                    id="app-title"
                    type="text"
                    required
                    minLength={5}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Semester Textbooks & Lab Manuals"
                    className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="app-category" className="block text-sm font-medium text-charcoal">
                    Assistance category
                  </label>
                  <select
                    id="app-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CampaignCategory)}
                    className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                  >
                    {(Object.keys(CATEGORY_LABELS) as CampaignCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {CATEGORY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="app-univ" className="block text-sm font-medium text-charcoal">
                      University
                    </label>
                    <input
                      id="app-univ"
                      type="text"
                      required
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="Addis Ababa University"
                      className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="app-dept" className="block text-sm font-medium text-charcoal">
                      Department / Year
                    </label>
                    <input
                      id="app-dept"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="3rd-Year Civil Eng."
                      className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="app-target" className="block text-sm font-medium text-charcoal">
                    Target amount (ETB)
                  </label>
                  <input
                    id="app-target"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={targetEtb}
                    onChange={(e) => setTargetEtb(e.target.value)}
                    placeholder="15000"
                    className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="app-circumstances" className="block text-sm font-medium text-charcoal">
                    Explain your circumstances
                  </label>
                  <textarea
                    id="app-circumstances"
                    required
                    minLength={20}
                    rows={4}
                    value={circumstances}
                    onChange={(e) => setCircumstances(e.target.value)}
                    placeholder="Describe the academic expense and why you need support..."
                    className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button type="submit" disabled={saving} className="btn-primary flex-1">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {saving
                      ? 'Saving…'
                      : editingId
                        ? 'Update & Resubmit'
                        : 'Submit Application'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={(e) => void handleSubmitApplication(e, false)}
                    className="btn-secondary"
                  >
                    Save Draft
                  </button>
                </div>
              </form>
            </div>

            {/* Notifications */}
            <div className="surface-card mt-6 p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-charcoal">
                  <Bell className="h-4 w-4 text-forest" aria-hidden="true" />
                  Notifications
                </h2>
                {unreadCount > 0 && <Badge tone="gold">{unreadCount} unread</Badge>}
              </div>

              {notifications.length === 0 ? (
                <p className="mt-3 text-sm text-charcoal-subtle">
                  No notifications yet. Review updates will appear here.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`rounded-md border p-3 text-xs ${
                        n.is_read
                          ? 'border-beige/70 bg-ivory text-charcoal-muted'
                          : 'border-sage-border bg-sage-soft/70 text-charcoal'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{n.title}</p>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => void handleMarkRead(n.id)}
                            className="shrink-0 font-medium text-forest hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="mt-1 leading-relaxed">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Applications, Private Documents & Approved Campaigns */}
          <section className="space-y-6 lg:col-span-7">
            <div className="surface-card p-6">
              <h2 className="font-serif text-xl font-semibold text-charcoal">
                My Applications ({applications.length})
              </h2>

              {loading ? (
                <p className="mt-4 text-sm text-charcoal-muted">Loading applications…</p>
              ) : applications.length === 0 ? (
                <p className="mt-4 text-sm text-charcoal-muted">
                  You have not submitted any assistance applications yet. Use the form on
                  the left to get started.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {applications.map((app) => {
                    const appDocs = documents.filter((d) => d.application_id === app.id);
                    const canEdit = app.status === 'draft' || app.status === 'info_requested';
                    return (
                      <div
                        key={app.id}
                        className="rounded-card border border-beige bg-ivory p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif text-lg font-semibold text-charcoal">
                              {app.title}
                            </h3>
                            <p className="text-xs text-charcoal-subtle">
                              {CATEGORY_LABELS[app.category]} · {app.university} · Target:{' '}
                              <strong className="text-charcoal">{formatEtb(app.target_etb)}</strong>
                            </p>
                          </div>
                          <Badge
                            tone={
                              app.status === 'approved'
                                ? 'sage'
                                : app.status === 'info_requested'
                                  ? 'gold'
                                  : app.status === 'rejected'
                                    ? 'neutral'
                                    : 'beige'
                            }
                          >
                            {getStatusLabel(app.status)}
                          </Badge>
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
                          {app.circumstances}
                        </p>

                        {app.admin_feedback && (
                          <div className="mt-3 rounded-md border border-gold/40 bg-gold-soft/70 p-3 text-xs text-charcoal">
                            <p className="font-semibold">Administrator Feedback</p>
                            <p className="mt-0.5 text-charcoal-muted">{app.admin_feedback}</p>
                          </div>
                        )}

                        {/* Private documents list */}
                        <div className="mt-4 border-t border-beige/70 pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal">
                              <Lock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                              Private Documents ({appDocs.length})
                            </p>

                            <label className="btn-secondary cursor-pointer px-3 py-1.5 text-xs">
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                              {uploadingForApp === app.id ? 'Uploading…' : 'Upload File'}
                              <input
                                type="file"
                                accept="application/pdf,image/jpeg,image/png,image/webp"
                                className="sr-only"
                                disabled={uploadingForApp === app.id}
                                onChange={(e) => void handleFileUpload(app.id, e)}
                              />
                            </label>
                          </div>

                          {appDocs.length > 0 && (
                            <ul className="mt-2.5 space-y-1.5">
                              {appDocs.map((doc) => (
                                <li
                                  key={doc.id}
                                  className="flex items-center justify-between gap-2 rounded bg-ivory-soft px-3 py-1.5 text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenDocument(doc)}
                                    className="inline-flex items-center gap-1.5 truncate font-medium text-forest hover:underline"
                                  >
                                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{doc.original_filename}</span>
                                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteDocument(doc)}
                                    className="text-charcoal-subtle hover:text-charcoal"
                                    title="Delete document"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {canEdit && (
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleEdit(app)}
                              className="text-xs font-semibold text-forest hover:underline"
                            >
                              {app.status === 'info_requested'
                                ? 'Edit & Resubmit Application'
                                : 'Edit Draft'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Approved campaigns */}
            <div className="surface-card p-6">
              <h2 className="font-serif text-xl font-semibold text-charcoal">
                My Campaigns ({campaigns.length})
              </h2>
              {campaigns.length === 0 ? (
                <p className="mt-3 text-sm text-charcoal-muted">
                  Approved applications automatically become public campaigns listed here.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-beige bg-ivory p-4 text-sm"
                    >
                      <div>
                        <Link
                          to={`/campaigns/${camp.slug}`}
                          className="font-serif text-base font-semibold text-charcoal hover:text-forest"
                        >
                          {camp.title}
                        </Link>
                        <p className="text-xs text-charcoal-subtle">
                          Target: {formatEtb(Number(camp.target_etb))} · Received:{' '}
                          {formatEthAmount(BigInt(camp.total_donated_wei || '0'), 4)} Sepolia ETH
                        </p>
                      </div>
                      <Badge tone={camp.onchain_campaign_id ? 'forest' : 'sage'}>
                        {camp.onchain_campaign_id
                          ? `On-Chain #${camp.onchain_campaign_id}`
                          : getStatusLabel(camp.status)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
