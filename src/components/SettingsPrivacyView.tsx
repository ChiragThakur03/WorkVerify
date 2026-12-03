import React, { useState, useEffect } from 'react';
import {
  Database,
  RefreshCw,
  Unlink,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Lock,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
  Terminal,
  Users,
  Compass,
  SlidersHorizontal,
  Sun,
  Moon,
} from 'lucide-react';
import {
  UserProfileData,
  AuditLogItem,
  SupabaseConnectionStatus,
  PrimaryWorkspaceRole,
} from '../types/workverify';
import { apiFetch } from '../lib/apiClient';
import { AppTheme } from '../lib/themeManager';

interface SettingsPrivacyViewProps {
  user: UserProfileData;
  auditLogs: AuditLogItem[];
  supabaseStatus: SupabaseConnectionStatus | null;
  onSyncGitHub: (username?: string) => Promise<void>;
  onDisconnectGitHub: () => Promise<void>;
  onDeleteAccountData: () => Promise<void>;
  onUpdateProfileMeta: (payload: {
    fullName?: string;
    roleTitle?: string;
    bio?: string;
    isPublicProfile?: boolean;
  }) => Promise<void>;
  onSwitchWorkspaceRole?: (role: PrimaryWorkspaceRole) => Promise<void>;
  onUserUpdated?: (updatedUser: UserProfileData, logs?: AuditLogItem[]) => void;
  onNavigate?: (path: string) => void;
  isSyncing: boolean;
  theme?: AppTheme;
  onToggleTheme?: () => void;
}

export const SettingsPrivacyView: React.FC<SettingsPrivacyViewProps> = ({
  user,
  auditLogs,
  supabaseStatus,
  onSyncGitHub,
  onDisconnectGitHub,
  onDeleteAccountData,
  onUpdateProfileMeta,
  onSwitchWorkspaceRole,
  onUserUpdated,
  onNavigate,
  isSyncing,
  theme = 'light',
  onToggleTheme,
}) => {
  const [usernameInput, setUsernameInput] = useState(user.githubUsername || '');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);
  const [schemaSql, setSchemaSql] = useState<string>('');
  const [showSchemaModal, setShowSchemaModal] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [fullName, setFullName] = useState(user.fullName);
  const [roleTitle, setRoleTitle] = useState(user.roleTitle);
  const [bio, setBio] = useState(user.bio);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  const [verifyCodeInput, setVerifyCodeInput] = useState(
    user.pendingVerificationPreviewCode || ''
  );
  const [securityStatus, setSecurityStatus] = useState<string | null>(null);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingSecurity, setIsUpdatingSecurity] = useState(false);

  useEffect(() => {
    setUsernameInput(user.githubUsername || '');
    setFullName(user.fullName);
    setRoleTitle(user.roleTitle);
    setBio(user.bio);
    if (user.pendingVerificationPreviewCode && !verifyCodeInput) {
      setVerifyCodeInput(user.pendingVerificationPreviewCode);
    }
  }, [
    user.githubUsername,
    user.fullName,
    user.roleTitle,
    user.bio,
    user.pendingVerificationPreviewCode,
    verifyCodeInput,
  ]);

  const shareUrl = `${window.location.origin}/profile/${encodeURIComponent(user.profileSlug)}`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2500);
    } catch {
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2500);
    }
  };

  const handleLoadSchema = async () => {
    setShowSchemaModal(true);
    if (!schemaSql) {
      try {
        const res = await apiFetch('/api/operations/schema');
        const data = await res.json();
        setSchemaSql(data.sql || '');
      } catch {
        setSchemaSql('-- Could not load supabase/schema.sql');
      }
    }
  };

  const handleCopySchema = async () => {
    if (!schemaSql) return;
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2500);
    } catch {
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2500);
    }
  };

  const handleDirectUsernameSync = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = usernameInput
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^(www\.)?github\.com\//i, '')
      .split('/')[0]
      .replace(/^@/, '')
      .trim();
    if (!cleaned) {
      setSyncError('Please enter a GitHub username before starting repository collection.');
      return;
    }
    setSyncError(null);
    try {
      await onSyncGitHub(cleaned);
    } catch (err: any) {
      setSyncError(err.message || 'Failed to sync GitHub user.');
    }
  };

  const handleStartGitHubOAuthPopup = async () => {
    setOauthMessage(null);
    try {
      const origin = window.location.origin;
      const res = await apiFetch(`/api/auth/github/url?origin=${encodeURIComponent(origin)}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setOauthMessage(
          data.error ||
            'GitHub OAuth Client ID is not configured yet. Use the Direct Public GitHub Username Collector below or add GITHUB_CLIENT_ID in Secrets.'
        );
        return;
      }
      window.open(data.url, 'github_oauth_popup', 'width=620,height=720');
    } catch (err: any) {
      setOauthMessage(err.message || 'Could not initiate GitHub OAuth flow.');
    }
  };

  const handleStartGoogleOAuthPopup = async () => {
    setSecurityError(null);
    setSecurityStatus(null);
    try {
      const origin = window.location.origin;
      const res = await apiFetch(`/api/auth/google/url?origin=${encodeURIComponent(origin)}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setSecurityStatus(
          data.error ||
            'Google OAuth credentials are not configured in environment secrets yet.'
        );
        return;
      }
      window.open(data.url, 'google_oauth_popup', 'width=560,height=680');
    } catch (err: any) {
      setSecurityError(err.message || 'Could not initiate Google OAuth.');
    }
  };

  const handleVerifyEmailNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecurityStatus(null);
    setIsUpdatingSecurity(true);
    try {
      const res = await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ tokenOrCode: verifyCodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not verify email.');
      }
      if (onUserUpdated && data.user) {
        onUserUpdated(data.user, data.auditLogs);
      }
      setSecurityStatus('Email address verified.');
    } catch (err: any) {
      setSecurityError(err.message || 'Verification failed.');
    } finally {
      setIsUpdatingSecurity(false);
    }
  };

  const handleResendVerification = async () => {
    setSecurityError(null);
    setSecurityStatus(null);
    setIsUpdatingSecurity(true);
    try {
      const res = await apiFetch('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not resend verification code.');
      }
      if (data.verificationCode) {
        setVerifyCodeInput(data.verificationCode);
      }
      if (onUserUpdated && data.user) {
        onUserUpdated(data.user, data.auditLogs);
      }
      setSecurityStatus(
        data.verificationCode
          ? `Issued new 6-digit verification code: ${data.verificationCode}`
          : 'Verification code re-issued.'
      );
    } catch (err: any) {
      setSecurityError(err.message || 'Could not resend code.');
    } finally {
      setIsUpdatingSecurity(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecurityStatus(null);
    setIsUpdatingSecurity(true);
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: currentPassword || undefined,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update password.');
      }
      setCurrentPassword('');
      setNewPassword('');
      if (onUserUpdated && data.user) {
        onUserUpdated(data.user, data.auditLogs);
      }
      setSecurityStatus('Password updated.');
    } catch (err: any) {
      setSecurityError(err.message || 'Password update failed.');
    } finally {
      setIsUpdatingSecurity(false);
    }
  };

  const handleUnlinkProvider = async (provider: 'email' | 'google' | 'github') => {
    setSecurityError(null);
    setSecurityStatus(null);
    setIsUpdatingSecurity(true);
    try {
      const res = await apiFetch('/api/auth/unlink-provider', {
        method: 'POST',
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not unlink provider.');
      }
      if (onUserUpdated && data.user) {
        onUserUpdated(data.user, data.auditLogs);
      }
      setSecurityStatus(`Unlinked ${provider} provider from your account.`);
    } catch (err: any) {
      setSecurityError(err.message || 'Unlink blocked.');
    } finally {
      setIsUpdatingSecurity(false);
    }
  };

  const handleSaveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    await onUpdateProfileMeta({ fullName, roleTitle, bio });
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 2500);
  };

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-ink">
              Workspace role, theme, and privacy controls
            </h1>
            <p className="text-xs text-muted">
              Primary role: <strong className="text-ink">{user.onboarding?.primaryRole || 'developer'}</strong> | Active view:{' '}
              <strong className="text-accent">{user.activeRole}</strong> | Theme:{' '}
              <strong className="text-ink">{theme}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="wv-btn wv-btn--compact"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Light mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dark mode</span>
                  </>
                )}
              </button>
            )}
            {(
              [
                ['developer', 'Developer', Terminal],
                ['recruiter', 'Recruiter', Users],
                ['other', 'Explorer', Compass],
              ] as const
            ).map(([roleKey, label, Icon]) => {
              const isActive = user.activeRole === roleKey;
              return (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => onSwitchWorkspaceRole && void onSwitchWorkspaceRole(roleKey)}
                  className={`px-3.5 py-2 wv-cell text-xs inline-flex items-center gap-1.5 ${
                    isActive ? 'wv-cell--active' : ''
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/onboarding')}
                className="wv-btn wv-btn--compact"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Re-run onboarding</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-ink">
          <div>
            <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Linked identities and account security</span>
            </h2>
            <p className="text-xs text-muted mt-1">
              Canonical email: <code className="text-ink font-extrabold">{user.email}</code> |{' '}
              {user.emailVerified ? (
                <span className="font-extrabold text-success">Verified email</span>
              ) : (
                <span className="wv-badge-amber">Unverified email</span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartGoogleOAuthPopup}
            className="wv-btn wv-btn--compact self-start"
          >
            <span>Link Google account</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {!user.emailVerified && (
          <form
            onSubmit={handleVerifyEmailNow}
            className="p-4 bg-warn-paper border-2 border-ink space-y-3 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="font-extrabold text-ink">
                Verify {user.email} to enable safe cross-provider linking
              </div>
              {user.pendingVerificationPreviewCode && (
                <span className="font-extrabold text-ink">
                  Code: {user.pendingVerificationPreviewCode}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                aria-label="6-digit verification code"
                required
                value={verifyCodeInput}
                onChange={(e) => setVerifyCodeInput(e.target.value)}
                placeholder="6-digit verification code"
                className="wv-input wv-input--compact w-56"
              />
              <button
                type="submit"
                disabled={isUpdatingSecurity}
                className="wv-btn wv-btn--compact wv-btn--primary"
              >
                Verify email
              </button>
              <button
                type="button"
                disabled={isUpdatingSecurity}
                onClick={handleResendVerification}
                className="wv-btn wv-btn--compact"
              >
                Resend code
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="space-y-3">
            <div className="font-extrabold text-ink">
              Linked sign-in providers ({user.linkedProviders?.length || 0})
            </div>
            <div className="divide-y divide-rule border-2 border-ink bg-paper-3">
              {(user.linkedProviders || []).map((item) => (
                <div
                  key={`${item.provider}_${item.providerId}`}
                  className="p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-extrabold text-ink">{item.provider}</div>
                    <div className="text-muted">
                      {item.displayName || item.email} |{' '}
                      {item.verified ? 'Verified' : 'Unverified'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isUpdatingSecurity}
                    onClick={() => void handleUnlinkProvider(item.provider)}
                    className="wv-btn wv-btn--compact text-error border-error"
                  >
                    Unlink
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted">
              Lockout protection keeps at least one active sign-in provider on your account.
            </p>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="font-extrabold text-ink flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>{user.hasPassword ? 'Change account password' : 'Set account password'}</span>
            </div>
            {user.hasPassword && (
              <div>
                <label htmlFor="sec-current-pw" className="block text-xs text-muted mb-1">
                  Current password
                </label>
                <input
                  id="sec-current-pw"
                  name="currentPassword"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="wv-input wv-input--compact"
                />
              </div>
            )}
            <div>
              <label htmlFor="sec-new-pw" className="block text-xs text-muted mb-1">
                New password (minimum 6 characters)
              </label>
              <input
                id="sec-new-pw"
                name="newPassword"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="6+ characters"
                className="wv-input wv-input--compact"
              />
            </div>
            <button
              type="submit"
              disabled={isUpdatingSecurity}
              className="wv-btn wv-btn--compact wv-btn--primary"
            >
              {user.hasPassword ? 'Update password' : 'Save password'}
            </button>
          </form>
        </div>

        {securityError && (
          <div
            role="alert"
            className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
            <span>{securityError}</span>
          </div>
        )}
        {securityStatus && (
          <div className="p-3 bg-success-paper border-2 border-success text-xs text-ink">
            {securityStatus}
          </div>
        )}
      </section>

      <section className="wv-surface p-6 space-y-6">
        <div className="pb-4 border-b-2 border-ink flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-ink">
              GitHub authorization and repository sync
            </h2>
            <p className="mt-1 text-xs text-muted max-w-3xl">
              Manage read-only GitHub collection (<code>read:user public_repo</code>).
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartGitHubOAuthPopup}
            className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
          >
            <span>Authorize GitHub OAuth</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {oauthMessage && (
          <div role="status" className="wv-well p-3.5 text-xs text-ink">
            {oauthMessage}
          </div>
        )}

        <form onSubmit={handleDirectUsernameSync} className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 max-w-md">
              <label
                htmlFor="github-username-input"
                className="block text-xs font-extrabold text-ink mb-1"
              >
                Collect public GitHub account (REST API)
              </label>
              <input
                id="github-username-input"
                name="githubUsername"
                type="text"
                value={usernameInput}
                onChange={(e) => {
                  setUsernameInput(e.target.value);
                  if (syncError) setSyncError(null);
                }}
                placeholder="octocat"
                className="wv-input wv-input--compact"
              />
            </div>

            <button
              type="submit"
              disabled={isSyncing}
              className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Collecting from GitHub…' : 'Run public repo collection'}</span>
            </button>
          </div>
          {syncError && (
            <p role="alert" className="text-xs font-extrabold text-error">
              {syncError}
            </p>
          )}
          <p className="text-xs text-muted">
            Read-only public scope only. WorkVerify never writes to your repositories or reads private organizations.
          </p>
        </form>
      </section>

      <section className="wv-surface p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
              {user.isPublicProfile ? (
                <>
                  <Share2 className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Public shareable profile active</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-ink" aria-hidden="true" />
                  <span>Profile private by default</span>
                </>
              )}
            </div>
            <p className="text-xs text-muted max-w-2xl">
              When published, external reviewers inspect your verified dossier at{' '}
              <code className="text-ink">/profile/{user.profileSlug}</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {user.isPublicProfile && (
              <>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="wv-btn wv-btn--compact"
                >
                  {copiedShareLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      <span>Copied link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy share link</span>
                    </>
                  )}
                </button>
                <a
                  href={`/profile/${encodeURIComponent(user.profileSlug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wv-btn wv-btn--compact no-underline"
                >
                  <span>Preview public profile</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </>
            )}

            <button
              type="button"
              onClick={() => void onUpdateProfileMeta({ isPublicProfile: !user.isPublicProfile })}
              className={`wv-btn wv-btn--compact ${
                user.isPublicProfile ? '' : 'wv-btn--primary'
              }`}
            >
              {user.isPublicProfile ? 'Unpublish profile' : 'Publish shareable profile'}
            </button>
          </div>
        </div>
      </section>

      <section className="wv-surface p-6 space-y-4">
        <h2 className="text-base font-extrabold text-ink">Profile details</h2>
        <form onSubmit={handleSaveProfileDetails} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label htmlFor="dev-fullname" className="block font-extrabold text-ink mb-1">
              Full name
            </label>
            <input
              id="dev-fullname"
              name="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="wv-input wv-input--compact"
            />
          </div>
          <div>
            <label htmlFor="dev-roletitle" className="block font-extrabold text-ink mb-1">
              Role / headline
            </label>
            <input
              id="dev-roletitle"
              name="roleTitle"
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="wv-input wv-input--compact"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="dev-bio" className="block font-extrabold text-ink mb-1">
              Engineering / hiring summary
            </label>
            <input
              id="dev-bio"
              name="bio"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="wv-input wv-input--compact"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-3">
            <button type="submit" className="wv-btn wv-btn--compact wv-btn--primary">
              Save profile metadata
            </button>
            {profileSavedToast && (
              <span className="text-xs font-extrabold text-success">Profile metadata saved.</span>
            )}
          </div>
        </form>
      </section>

      <section className="wv-surface p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
              <Database className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Supabase PostgreSQL persistence layer</span>
            </h2>
            <p className="mt-1 text-xs text-muted">
              Mode:{' '}
              <span className="font-extrabold text-ink">
                {supabaseStatus?.authMode || 'Supabase PostgreSQL Adapter'}
              </span>
              {supabaseStatus?.projectUrl && (
                <span> | Endpoint: <code>{supabaseStatus.projectUrl}</code></span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadSchema}
            className="wv-btn wv-btn--compact shrink-0"
          >
            {showSchemaModal ? 'View Supabase SQL schema' : 'Inspect Supabase DDL'}
          </button>
        </div>

        {showSchemaModal && (
          <div className="wv-well p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-ink">
                supabase/schema.sql
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySchema}
                  className="wv-btn wv-btn--compact"
                >
                  {copiedSchema ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      <span>Copied SQL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy SQL</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchemaModal(false)}
                  className="wv-btn wv-btn--compact"
                >
                  Close
                </button>
              </div>
            </div>
            <pre className="text-xs overflow-x-auto max-h-64 text-ink-2">
              {schemaSql || 'Loading schema…'}
            </pre>
          </div>
        )}
      </section>

      <section className="wv-surface p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-ink">
            Disconnect GitHub and data deletion
          </h2>
          <p className="mt-1 text-xs text-muted">
            Disconnecting revokes OAuth tokens and hides shared profile links. Deleting purges stored repositories, commit attributions, job descriptions, and skill assessments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={!user.githubConnected}
            onClick={() => void onDisconnectGitHub()}
            className="wv-btn wv-btn--compact"
          >
            <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Disconnect GitHub access</span>
          </button>

          {!confirmDeleteOpen ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="wv-btn wv-btn--compact border-error text-error"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete account data</span>
            </button>
          ) : (
            <div className="inline-flex flex-wrap items-center gap-2 p-2 bg-error-paper border-2 border-error">
              <span className="text-xs font-extrabold text-ink px-1">
                Confirm permanent purge?
              </span>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteAccountData();
                  setConfirmDeleteOpen(false);
                }}
                className="wv-btn wv-btn--compact border-error text-error font-extrabold"
              >
                Delete all data
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="wv-btn wv-btn--compact"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="wv-surface overflow-hidden">
        <div className="p-4 border-b-2 border-ink bg-paper-2">
          <h2 className="text-sm font-extrabold text-ink">
            Operations, rate limit, and privacy audit log
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full wv-table text-left border-collapse text-xs">
            <thead>
              <tr className="bg-paper-2">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-3">Operation</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Details</th>
                <th className="py-2.5 px-4 text-right">Rate limit</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-4 text-center text-xs text-muted">
                    No operations recorded yet in this session.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-paper">
                    <td className="py-3 px-4 num text-muted whitespace-nowrap">
                      {log.createdAt.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-ink whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={
                          log.status === 'SUCCESS'
                            ? 'wv-badge-accent'
                            : log.status === 'WARNING'
                            ? 'wv-badge-amber'
                            : 'inline-flex px-2 py-0.5 bg-error-paper text-error border border-error font-extrabold'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-ink-2">{log.details}</td>
                    <td className="py-3 px-4 text-right num text-muted whitespace-nowrap">
                      {log.rateLimitRemaining !== undefined
                        ? `${log.rateLimitRemaining} rem`
                        : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
