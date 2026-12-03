import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  User,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { apiFetch, setStoredSessionToken } from '../lib/apiClient';
import {
  UserProfileData,
  ExtractedJobDescription,
  AuditLogItem,
  SavedRecruiterAssessmentItem,
} from '../types/workverify';

export type AuthScreenMode = 'login' | 'register' | 'verify-email' | 'forgot-password' | 'reset-password';

interface AuthViewProps {
  initialMode?: AuthScreenMode;
  initialToken?: string;
  currentUser?: UserProfileData | null;
  onAuthSuccess: (payload: {
    user: UserProfileData;
    token?: string;
    jobDescriptions?: ExtractedJobDescription[];
    recruiterAssessments?: SavedRecruiterAssessmentItem[];
    auditLogs?: AuditLogItem[];
    isNewRegistration?: boolean;
  }) => void;
  onUserUpdated?: (user: UserProfileData, logs?: AuditLogItem[]) => void;
  onNavigate: (path: string) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  initialToken = '',
  currentUser,
  onAuthSuccess,
  onUserUpdated,
  onNavigate,
}) => {
  const [mode, setMode] = useState<AuthScreenMode>(initialMode);
  const [email, setEmail] = useState(currentUser?.email || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [verificationCodeInput, setVerificationCodeInput] = useState(initialToken || '');
  const [resetTokenInput, setResetTokenInput] = useState(initialToken || '');
  const [newPasswordInput, setNewPasswordInput] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [previewVerificationCode, setPreviewVerificationCode] = useState<string | null>(
    currentUser?.pendingVerificationPreviewCode || null
  );
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setStatusMessage(null);
  }, [initialMode]);

  useEffect(() => {
    if (currentUser?.pendingVerificationPreviewCode) {
      setPreviewVerificationCode(currentUser.pendingVerificationPreviewCode);
    }
    if (currentUser?.email && !email) {
      setEmail(currentUser.email);
    }
  }, [currentUser, email]);

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { email: email.trim(), password, fullName: fullName.trim() }
          : { email: email.trim(), password };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      if (data.token) {
        setStoredSessionToken(data.token);
      }
      if (data.verificationCode) {
        setPreviewVerificationCode(data.verificationCode);
      }

      onAuthSuccess({
        user: data.user,
        token: data.token,
        jobDescriptions: data.jobDescriptions || [],
        recruiterAssessments: data.recruiterAssessments || [],
        auditLogs: data.auditLogs || [],
        isNewRegistration: mode === 'register',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not complete authentication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const res = await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ tokenOrCode: verificationCodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Verification failed.');
      }

      setStatusMessage('Email address verified. Opening workspace…');
      if (onUserUpdated && data.user) {
        onUserUpdated(data.user, data.auditLogs);
      }
      setTimeout(() => {
        if (data.user && !data.user.onboarding?.completed) {
          onNavigate('/onboarding');
        } else {
          onNavigate('/app');
        }
      }, 600);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not verify email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() || currentUser?.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not resend verification code.');
      }
      if (data.verificationCode) {
        setPreviewVerificationCode(data.verificationCode);
        setVerificationCodeInput(data.verificationCode);
      }
      setStatusMessage('A fresh 6-digit verification code has been issued.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend verification code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not request password reset.');
      }
      if (data.resetCode) {
        setPreviewResetCode(data.resetCode);
        setResetTokenInput(data.resetCode);
      }
      setStatusMessage(
        data.message ||
          'Password reset code generated. Enter your reset code and new password below.'
      );
      setMode('reset-password');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate password reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          tokenOrCode: resetTokenInput.trim(),
          newPassword: newPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password reset failed.');
      }
      if (data.token) {
        setStoredSessionToken(data.token);
      }
      onAuthSuccess({
        user: data.user,
        token: data.token,
        jobDescriptions: data.jobDescriptions || [],
        recruiterAssessments: data.recruiterAssessments || [],
        auditLogs: data.auditLogs || [],
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setErrorMsg(null);
    setStatusMessage(null);
    try {
      const origin = window.location.origin;
      const res = await apiFetch(`/api/auth/google/url?origin=${encodeURIComponent(origin)}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setStatusMessage(
          data.error ||
            'Google OAuth is not configured in environment secrets yet. Sign up or sign in with your email address above.'
        );
        return;
      }
      window.open(data.url, 'google_oauth_popup', 'width=560,height=680');
    } catch (err: any) {
      setStatusMessage(err.message || 'Could not start Google OAuth flow.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="wv-surface p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-ink">
            {mode === 'register' && 'Create WorkVerify account'}
            {mode === 'login' && 'Sign in to WorkVerify'}
            {mode === 'verify-email' && 'Verify your email address'}
            {mode === 'forgot-password' && 'Reset your password'}
            {mode === 'reset-password' && 'Set a new password'}
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            {mode === 'register' &&
              'Sign up with email or Google. Connect GitHub inside your workspace whenever needed.'}
            {mode === 'login' &&
              'Open your Developer or Recruiter workspace and saved evidence reports.'}
            {mode === 'verify-email' &&
              'Confirm email ownership to enable linked accounts and security logs.'}
            {mode === 'forgot-password' &&
              'Enter your account email to receive a temporary reset code.'}
            {mode === 'reset-password' &&
              'Enter your 6-digit reset code and a new password (6+ characters).'}
          </p>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 border-2 border-ink divide-x-2 divide-ink">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                onNavigate('/login');
              }}
              className={`py-2.5 text-xs font-extrabold cursor-pointer ${
                mode === 'login'
                  ? 'bg-plate text-plate-ink'
                  : 'bg-paper-3 text-ink hover:bg-paper-2'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                onNavigate('/signup');
              }}
              className={`py-2.5 text-xs font-extrabold cursor-pointer ${
                mode === 'register'
                  ? 'bg-plate text-plate-ink'
                  : 'bg-paper-3 text-ink hover:bg-paper-2'
              }`}
            >
              Create account
            </button>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleOAuth}
              className="wv-btn w-full"
            >
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-muted">
              <div className="border-t border-rule flex-1" />
              <span>or with email</span>
              <div className="border-t border-rule flex-1" />
            </div>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <form onSubmit={handleLoginOrRegister} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-ink-2 mb-1.5"
                >
                  Full name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="auth-fullname"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Sharma"
                    className="wv-input pl-9"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="wv-input pl-9"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-ink-2"
                >
                  Password {mode === 'register' && '(minimum 6 characters)'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot-password');
                      onNavigate('/forgot-password');
                    }}
                    className="text-xs font-medium text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6+ characters"
                  className="wv-input pl-9"
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 bg-warn-paper border-2 border-ink text-xs text-ink">
                {statusMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="wv-btn wv-btn--primary w-full"
            >
              <span>
                {isSubmitting
                  ? 'Authenticating…'
                  : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {mode === 'verify-email' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            {previewVerificationCode && (
              <div className="wv-plate p-4 text-xs space-y-1.5">
                <div className="font-extrabold flex items-center justify-between text-plate-ink">
                  <span>Verification code issued</span>
                  <button
                    type="button"
                    onClick={() => setVerificationCodeInput(previewVerificationCode)}
                    className="underline text-accent-2 cursor-pointer bg-transparent border-0 p-0"
                  >
                    Auto-fill {previewVerificationCode}
                  </button>
                </div>
                <p className="text-plate-muted">
                  Your 6-digit code is{' '}
                  <code className="wv-plate-figure">{previewVerificationCode}</code>.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="verify-code-input"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                6-digit verification code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="verify-code-input"
                  name="verificationCode"
                  type="text"
                  required
                  value={verificationCodeInput}
                  onChange={(e) => setVerificationCodeInput(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="wv-input pl-9"
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 bg-success-paper border-2 border-success text-xs text-ink flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="wv-btn wv-btn--primary w-full"
            >
              <span>{isSubmitting ? 'Verifying…' : 'Verify email address'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={isSubmitting}
                className="text-accent font-medium hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resend code</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    currentUser && !currentUser.onboarding?.completed ? '/onboarding' : '/app'
                  )
                }
                className="text-muted hover:text-ink cursor-pointer bg-transparent border-0 p-0"
              >
                Verify later
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot-password' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Account email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="wv-input pl-9"
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="wv-btn wv-btn--primary w-full"
            >
              {isSubmitting ? 'Issuing reset code…' : 'Send password reset code'}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  onNavigate('/login');
                }}
                className="text-xs font-medium text-muted hover:text-ink cursor-pointer bg-transparent border-0 p-0"
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}

        {mode === 'reset-password' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {previewResetCode && (
              <div className="wv-plate p-4 text-xs space-y-1">
                <div className="font-extrabold text-plate-ink">Password reset code issued</div>
                <p className="text-plate-muted">
                  Use code <code className="wv-plate-figure">{previewResetCode}</code> within 60 minutes.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Email address
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="wv-input"
              />
            </div>

            <div>
              <label
                htmlFor="reset-code"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                6-digit reset code or token
              </label>
              <input
                id="reset-code"
                name="resetCode"
                type="text"
                required
                value={resetTokenInput}
                onChange={(e) => setResetTokenInput(e.target.value)}
                placeholder="Enter 6-digit reset code"
                className="wv-input"
              />
            </div>

            <div>
              <label
                htmlFor="reset-new-password"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                New password (minimum 6 characters)
              </label>
              <input
                id="reset-new-password"
                name="newPassword"
                type="password"
                required
                minLength={6}
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="6+ characters"
                className="wv-input"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="wv-btn wv-btn--primary w-full"
            >
              {isSubmitting ? 'Updating password…' : 'Reset password and sign in'}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  onNavigate('/login');
                }}
                className="text-xs font-medium text-muted hover:text-ink cursor-pointer bg-transparent border-0 p-0"
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-rule text-center">
          <button
            type="button"
            onClick={() => onNavigate('/analyze')}
            className="text-xs font-medium text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
          >
            Open public URL inspector
          </button>
        </div>
      </div>
    </div>
  );
};
