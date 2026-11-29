import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Eye,
  EyeOff,
  QrCode,
  Coins,
  GitMerge,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';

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
  const { login, signup, demoLogin } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Forms
  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'rahul@example.com',
      password: 'password123',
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
    } catch {
      setAuthError('Invalid credentials. Please try again or use the demo account.');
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
    } catch {
      setAuthError('Could not create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoAccount = () => {
    demoLogin();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen w-full flex bg-bg text-text">
      {/* LEFT PANEL (Desktop): Gradient, Tagline, Benefits & Animated Balances */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-indigo-800 via-indigo-900 to-slate-950 text-white p-12 flex-col justify-between overflow-hidden">
        {/* Background Decorative Blur circles */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-accent/20 rounded-full blur-3xl pointer-events-none" />

        {/* Brand header */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-white text-primary rounded-2xl flex flex-col items-center justify-center gap-1 shadow-lg">
              <span className="w-5 h-1 bg-primary rounded-full" />
              <span className="w-5 h-1 bg-primary rounded-full" />
            </div>
            <span className="text-2xl font-black tracking-tight">{t('brand.name')}</span>
          </div>
          <p className="mt-4 text-xl font-medium text-indigo-100 max-w-md">
            {t('brand.tagline')}
          </p>
          <p className="mt-2 text-sm text-indigo-200/80 max-w-sm">
            {t('brand.shortDesc')}
          </p>
        </div>

        {/* Animated Balances Evening Out Illustration */}
        <div className="relative z-10 my-8 p-6 rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 max-w-md">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Live Balance Equilibrium
            </span>
            <span className="text-xs font-mono text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Perfectly Even
            </span>
          </div>

          {/* Animated visual balance bars */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-medium text-indigo-100 mb-1">
                <span>Rahul (Paid for Villa)</span>
                <span className="text-emerald-300 font-mono">+₹4,850</span>
              </div>
              <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-emerald-400 rounded-full"
                  initial={{ width: '85%' }}
                  animate={{ width: ['85%', '50%', '50%'] }}
                  transition={{ duration: 3, repeat: Infinity, repeatDelay: 1.5 }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-indigo-100 mb-1">
                <span>Priya & Soham</span>
                <span className="text-orange-300 font-mono">-₹4,850</span>
              </div>
              <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-orange-400 rounded-full"
                  initial={{ width: '15%' }}
                  animate={{ width: ['15%', '50%', '50%'] }}
                  transition={{ duration: 3, repeat: Infinity, repeatDelay: 1.5 }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-center gap-2 text-xs font-semibold text-white/90">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            >
              <GitMerge className="w-4 h-4 text-accent" />
            </motion.div>
            <span>Debt minimization active — 4 transfers reduced to 1 UPI payment</span>
          </div>
        </div>

        {/* 3 Key Benefits */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-white/10 text-accent shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">{t('auth.heroPoint1Title')}</h4>
              <p className="text-xs text-indigo-200/80">{t('auth.heroPoint1Desc')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-white/10 text-emerald-400 shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">{t('auth.heroPoint2Title')}</h4>
              <p className="text-xs text-indigo-200/80">{t('auth.heroPoint2Desc')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-white/10 text-amber-400 shrink-0">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">{t('auth.heroPoint3Title')}</h4>
              <p className="text-xs text-indigo-200/80">{t('auth.heroPoint3Desc')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Form, Controls, Tabs */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-12 relative overflow-y-auto">
        {/* Top Controls: Language & Theme */}
        <div className="flex items-center justify-between mb-8">
          <div className="lg:hidden">
            <Logo size="md" />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </div>

        {/* Center Container */}
        <div className="w-full max-w-md mx-auto my-auto">
          {/* Header Title */}
          <div className="text-center sm:text-left mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              {activeTab === 'login' ? t('auth.welcomeBack') : t('auth.createAccount')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {activeTab === 'login' ? t('auth.loginSubtitle') : t('auth.signupSubtitle')}
            </p>
          </div>

          {/* Quick Demo Button */}
          <button
            type="button"
            onClick={handleDemoAccount}
            className="w-full mb-5 py-3 px-4 rounded-2xl bg-primary/10 border-2 border-primary/25 hover:bg-primary/15 text-primary text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:scale-[1.01]"
          >
            <span>{t('auth.demoButton')}</span>
            <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full font-semibold">
              Instant
            </span>
          </button>

          {/* Tab Selector */}
          <div className="grid grid-cols-2 p-1 mb-6 rounded-2xl bg-card border border-border shadow-sm">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setAuthError(null);
              }}
              className={`py-2 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'login'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-text'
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
              className={`py-2 text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'signup'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-text'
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

          {/* Google Button (UI) */}
          <button
            type="button"
            onClick={handleDemoAccount}
            className="w-full py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-bg text-text text-sm font-medium flex items-center justify-center gap-2.5 shadow-sm transition-colors"
          >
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
            <span>{t('auth.googleButton')}</span>
          </button>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-muted pt-6">
          &copy; {new Date().getFullYear()} Evenly. {t('brand.tagline')}
        </div>
      </div>
    </div>
  );
};
