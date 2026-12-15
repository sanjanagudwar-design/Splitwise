import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { PhoneViewModal } from '../components/ui/PhoneViewModal';
import { isInsidePhonePreview } from '../lib/phonePreview';
import { useAuth } from '../context/AuthContext';
import {
  getGoogleClientId,
  isEnvGoogleClientId,
  saveGoogleClientId,
  startGoogleRedirectSignIn,
} from '../lib/googleAuth';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

const signupSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().min(1, 'Email is required').email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm password is required'),
    rememberMe: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

export const AuthPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, loginWithGoogle, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(
    location.pathname === '/signup' ? 'signup' : 'login'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);
  const [googleClientIdInput, setGoogleClientIdInput] = useState(() => getGoogleClientId());
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const [phoneViewOpen, setPhoneViewOpen] = useState(false);
  const inPhonePreview = isInsidePhonePreview();

  useEffect(() => {
    setActiveTab(location.pathname === '/signup' ? 'signup' : 'login');
    setAuthError(null);
  }, [location.pathname]);

  // Forms
  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  const {
    register: registerSignup,
    handleSubmit: handleSignupSubmit,
    watch: watchSignup,
    formState: { errors: signupErrors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      rememberMe: true,
    },
  });

  const passwordValue = watchSignup('password') || '';

  // Password strength calculator
  const calculateStrength = (pwd: string) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) || /[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const strength = calculateStrength(passwordValue);

  const getStrengthLabel = () => {
    if (strength <= 1) return { label: t('auth.strengthWeak'), color: 'bg-danger text-danger' };
    if (strength <= 3) return { label: t('auth.strengthMedium'), color: 'bg-amber-500 text-amber-500' };
    return { label: t('auth.strengthStrong'), color: 'bg-owed text-owed' };
  };

  const onLogin = async (data: LoginFormValues) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await login(data.email, data.password);
      navigate('/dashboard');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const onSignup = async (data: SignupFormValues) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await signup(data.name, data.email, data.password);
      navigate('/dashboard');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async (overrideId?: string) => {
    setAuthError(null);
    const activeClientId = (overrideId ?? getGoogleClientId()).trim();
    if (!activeClientId) {
      setShowGoogleSetup(true);
      return;
    }

    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(activeClientId);
      setShowGoogleSetup(false);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg === 'GOOGLE_CLIENT_ID_MISSING') {
        setShowGoogleSetup(true);
      } else {
        setAuthError(msg);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSaveGoogleClientId = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const saved = saveGoogleClientId(googleClientIdInput);
      await handleGoogleSignIn(saved);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Invalid Google OAuth Client ID.');
    }
  };

  const handleCopyOrigin = () => {
    navigator.clipboard.writeText(window.location.origin);
    setCopiedOrigin(true);
    setTimeout(() => setCopiedOrigin(false), 2000);
  };

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F9FAFB] dark:bg-bg text-text">
      {/* Classic Splitwise Solid Teal Top Header */}
      <header className="w-full bg-[#0F766E] text-white border-b border-[#0B5A54] shadow-sm">
        <div className="max-w-[980px] mx-auto px-4 h-12 flex items-center justify-between">
          <Link to="/" className="flex items-center shrink-0">
            <Logo size="sm" variant="light" showTagline={false} />
          </Link>
          <div className="flex items-center gap-2">
            {!inPhonePreview && (
              <button
                type="button"
                onClick={() => setPhoneViewOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                title="Open Android Phone View"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Phone View</span>
              </button>
            )}
            <LanguageSelector compact variant="brand" />
            <ThemeToggle variant="brand" />
          </div>
        </div>
      </header>

      {/* Centered Splitwise Paper Card */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[480px] bg-card border border-[#CCCCCC] dark:border-border rounded-[6px] shadow-[0_2px_10px_rgba(0,0,0,0.08)] p-6 sm:p-8">
          {/* Header Title */}
          <div className="mb-5">
            <h1 className="text-2xl font-bold text-text tracking-tight">
              {activeTab === 'login' ? 'Log in' : 'Introduce yourself'}
            </h1>
            <p className="mt-1 text-xs text-muted">
              {activeTab === 'login' ? t('auth.loginSubtitle') : t('auth.signupSubtitle')}
            </p>
          </div>

          {/* Tab Selector */}
          <div className="grid grid-cols-2 border-b border-border mb-5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-bold border-b-2 transition-colors ${
                activeTab === 'login'
                  ? 'border-[#0F766E] text-[#0F766E]'
                  : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {t('auth.tabLogin')}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('signup');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-bold border-b-2 transition-colors ${
                activeTab === 'signup'
                  ? 'border-[#0F766E] text-[#0F766E]'
                  : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {t('auth.tabSignup')}
            </button>
          </div>

          {/* Error Banner */}
          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-danger/10 border border-danger/20 text-danger text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {/* Animated Tab Content */}
          <AnimatePresence mode="wait">
            {activeTab === 'login' ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                onSubmit={handleLoginSubmit(onLogin)}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    {...registerLogin('email')}
                    placeholder={t('auth.emailPlaceholder')}
                    className={`w-full px-4 py-2.5 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                      loginErrors.email ? 'border-danger' : 'border-border'
                    }`}
                  />
                  {loginErrors.email && (
                    <p className="mt-1 text-xs text-danger">{loginErrors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-text uppercase tracking-wider">
                      {t('auth.password')}
                    </label>
                    <a
                      href="#forgot"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Password reset instructions sent to your email.');
                      }}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      {t('auth.forgotPassword')}
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...registerLogin('password')}
                      placeholder={t('auth.passwordPlaceholder')}
                      className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                        loginErrors.password ? 'border-danger' : 'border-border'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text p-1"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {loginErrors.password && (
                    <p className="mt-1 text-xs text-danger">{loginErrors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center">
                  <input
                    id="remember-me-login"
                    type="checkbox"
                    {...registerLogin('rememberMe')}
                    className="w-4 h-4 rounded text-primary focus:ring-primary border-border bg-card"
                  />
                  <label htmlFor="remember-me-login" className="ml-2 text-xs text-muted">
                    {t('auth.rememberMe')}
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full btn-primary !py-3 text-sm font-bold shadow-md"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    t('auth.tabLogin')
                  )}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="signup-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                onSubmit={handleSignupSubmit(onSignup)}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                    {t('auth.fullName')}
                  </label>
                  <input
                    type="text"
                    {...registerSignup('name')}
                    placeholder={t('auth.fullNamePlaceholder')}
                    className={`w-full px-4 py-2.5 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                      signupErrors.name ? 'border-danger' : 'border-border'
                    }`}
                  />
                  {signupErrors.name && (
                    <p className="mt-1 text-xs text-danger">{signupErrors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    {...registerSignup('email')}
                    placeholder={t('auth.emailPlaceholder')}
                    className={`w-full px-4 py-2.5 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                      signupErrors.email ? 'border-danger' : 'border-border'
                    }`}
                  />
                  {signupErrors.email && (
                    <p className="mt-1 text-xs text-danger">{signupErrors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                    {t('auth.password')}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...registerSignup('password')}
                      placeholder={t('auth.passwordPlaceholder')}
                      className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                        signupErrors.password ? 'border-danger' : 'border-border'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text p-1"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {signupErrors.password && (
                    <p className="mt-1 text-xs text-danger">{signupErrors.password.message}</p>
                  )}

                  {/* Password Strength Meter */}
                  {passwordValue.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted">{t('auth.passwordStrength')}:</span>
                        <span className={`font-semibold ${getStrengthLabel().color.split(' ')[1]}`}>
                          {getStrengthLabel().label}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 h-1.5">
                        <div
                          className={`rounded-full transition-colors ${
                            strength >= 1 ? getStrengthLabel().color.split(' ')[0] : 'bg-border'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-colors ${
                            strength >= 2 ? getStrengthLabel().color.split(' ')[0] : 'bg-border'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-colors ${
                            strength >= 3 ? getStrengthLabel().color.split(' ')[0] : 'bg-border'
                          }`}
                        />
                        <div
                          className={`rounded-full transition-colors ${
                            strength >= 4 ? getStrengthLabel().color.split(' ')[0] : 'bg-border'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                    {t('auth.confirmPassword')}
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      {...registerSignup('confirmPassword')}
                      placeholder={t('auth.confirmPasswordPlaceholder')}
                      className={`w-full px-4 py-2.5 pr-10 rounded-xl border bg-card text-text placeholder:text-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors ${
                        signupErrors.confirmPassword ? 'border-danger' : 'border-border'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text p-1"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {signupErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-danger">{signupErrors.confirmPassword.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full btn-primary !py-3 text-sm font-bold shadow-md"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    t('auth.tabSignup')
                  )}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Social / Google separator */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <span className="relative px-3 bg-bg text-xs font-medium text-muted">
              {t('auth.orContinueWith')}
            </span>
          </div>

          {/* Google Sign-In Button (Real Google OAuth) */}
          <button
            type="button"
            disabled={isGoogleLoading}
            onClick={() => handleGoogleSignIn()}
            className="w-full py-2.5 px-4 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-text text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
            )}
            <span>{isGoogleLoading ? 'Connecting to Google...' : t('auth.googleButton')}</span>
          </button>

          {getGoogleClientId() && !showGoogleSetup && (
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => startGoogleRedirectSignIn()}
                className="font-medium text-[#0F766E] hover:underline"
              >
                Popup blocked? Use Google redirect
              </button>
              {!isEnvGoogleClientId() && (
                <button
                  type="button"
                  onClick={() => setShowGoogleSetup(true)}
                  className="font-medium text-muted hover:text-[#0F766E] underline"
                >
                  Change Client ID
                </button>
              )}
            </div>
          )}

          {/* Real Google OAuth Setup Drawer (shown only if no Client ID is configured yet) */}
          {showGoogleSetup && (
            <form
              onSubmit={handleSaveGoogleClientId}
              className="mt-4 p-4 rounded-[6px] border border-[#0F766E]/30 bg-[#0F766E]/5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-text">Connect Real Google Sign-In</p>
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-[#0F766E] hover:underline inline-flex items-center gap-1"
                >
                  <span>Google Cloud Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <p className="text-[11px] text-muted leading-relaxed">
                Google Sign-In uses real OAuth 2.0 (never a demo account). Create a <strong>Web application</strong> OAuth Client ID in Google Cloud Console and authorize this origin:
              </p>

              <div className="flex items-center gap-1.5">
                <code className="flex-1 px-2 py-1.5 rounded bg-card border border-border font-mono text-[11px] text-text truncate">
                  {typeof window !== 'undefined' ? window.location.origin : ''}
                </code>
                <button
                  type="button"
                  onClick={handleCopyOrigin}
                  className="px-2.5 py-1.5 rounded border border-border bg-card hover:bg-bg text-[11px] font-semibold text-text inline-flex items-center gap-1 shrink-0"
                >
                  {copiedOrigin ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedOrigin ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-text mb-1">
                  Google OAuth Client ID
                </label>
                <input
                  type="text"
                  value={googleClientIdInput}
                  onChange={(e) => setGoogleClientIdInput(e.target.value)}
                  placeholder="1234567890-abc123def.apps.googleusercontent.com"
                  className="w-full px-3 py-2 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-text font-mono text-xs focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isGoogleLoading}
                  className="flex-1 py-2 px-3 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs transition-colors"
                >
                  Save &amp; Sign in with Google
                </button>
                <button
                  type="button"
                  onClick={() => setShowGoogleSetup(false)}
                  className="py-2 px-3 rounded-[4px] border border-border bg-card text-xs font-semibold text-muted hover:text-text"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="text-center text-xs text-muted pt-6">
          &copy; {new Date().getFullYear()} Evenly. {t('brand.tagline')}
        </div>
      </div>

      {!inPhonePreview && phoneViewOpen && (
        <PhoneViewModal
          isOpen={phoneViewOpen}
          onClose={() => setPhoneViewOpen(false)}
          initialHash="#/login"
        />
      )}
    </div>
  );
};
