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
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { PhoneViewModal } from '../components/ui/PhoneViewModal';
import { isInsidePhonePreview } from '../lib/phonePreview';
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
  const [phoneViewOpen, setPhoneViewOpen] = useState(false);
  const inPhonePreview = isInsidePhonePreview();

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
      {/* LEFT PANEL (Desktop): Solid Executive Obsidian with High-Contrast Live Ledger Stack */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#0B1120] text-white p-10 lg:p-12 flex-col justify-between overflow-hidden border-r border-slate-800/80">
        {/* Subtle executive geometry lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0a_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0a_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />

        {/* Brand header */}
        <div className="relative z-10">
          <Logo size="lg" variant="light" showText={true} />
          <h2 className="mt-6 text-2xl lg:text-3xl font-black text-white tracking-tight leading-snug">
            Split expenses easily.<br />
            <span className="text-emerald-400">Settle instantly via UPI.</span>
          </h2>
          <p className="mt-2.5 text-xs lg:text-sm text-slate-300 max-w-md leading-relaxed font-normal">
            The modern expense sharing platform built for Indian flats, road trips, and weekend dinners. Calculated to the exact paise with 1-tap instant UPI settlement.
          </p>
        </div>

        {/* Creative "Oh My God" Live Multi-Layer Ledger Stack */}
        <div className="relative z-10 my-6 max-w-md space-y-3">
          {/* Card 1: Live Expense Bill */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-xl backdrop-blur-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-white tracking-wide">
                  Goa Villa & Dinner
                </span>
              </div>
              <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-950/70 px-2 py-0.5 rounded-md border border-emerald-800/60">
                ₹16,400.00
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="text-slate-400">Paid in full by Rahul</span>
              <span className="font-mono text-emerald-300">₹4,100 / person</span>
            </div>

            {/* 4 Member Chips */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <div className="px-2 py-1 rounded-lg bg-emerald-900/40 border border-emerald-700/50 text-center">
                <span className="block text-[10px] text-emerald-300 font-bold truncate">Rahul</span>
                <span className="block text-[9px] text-emerald-400 font-mono font-bold">Paid</span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-center">
                <span className="block text-[10px] text-slate-200 font-bold truncate">Priya</span>
                <span className="block text-[9px] text-orange-400 font-mono font-bold">₹4,100</span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-center">
                <span className="block text-[10px] text-slate-200 font-bold truncate">Soham</span>
                <span className="block text-[9px] text-orange-400 font-mono font-bold">₹4,100</span>
              </div>
              <div className="px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-center">
                <span className="block text-[10px] text-slate-200 font-bold truncate">Ananya</span>
                <span className="block text-[9px] text-orange-400 font-mono font-bold">₹4,100</span>
              </div>
            </div>
          </div>

          {/* Animated Connecting Debt Simplifier Bridge */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-[11px]">
                ⚡
              </div>
              <span className="text-[11px] font-semibold text-slate-200">
                Debt Simplifier: 6 debts reduced to 1 UPI transfer
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
              O(V log V)
            </span>
          </div>

          {/* Card 2: Instant UPI Settlement Receipt */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-800/50 shadow-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">Settled via Google Pay UPI</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Ref #UPI-40291</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-300">Priya ➔ Rahul</span>
              <span className="text-xs font-mono font-black text-emerald-400">₹4,100.00 Settled</span>
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span>Zero Paise Discrepancy Verified</span>
              <span className="text-emerald-400 font-bold">Status: All Even (₹0.00) ✓</span>
            </div>
          </div>
        </div>

        {/* 3 Solid Benefit Proof Points */}
        <div className="relative z-10 grid grid-cols-3 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <QrCode className="w-3.5 h-3.5" />
            </div>
            <h4 className="text-xs font-bold text-white">1-Tap UPI QR</h4>
            <p className="text-[10px] text-slate-400 leading-tight">Instant settle with GPay or PhonePe</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Coins className="w-3.5 h-3.5" />
            </div>
            <h4 className="text-xs font-bold text-white">Paise Exact</h4>
            <p className="text-[10px] text-slate-400 leading-tight">Modulo distribution guarantees 0 loss</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <h4 className="text-xs font-bold text-white">Bank-Grade</h4>
            <p className="text-[10px] text-slate-400 leading-tight">Zero-sum balance double-entry verification</p>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Form, Controls, Tabs */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-12 relative overflow-y-auto">
        {/* Top Controls: Phone View, Language & Theme */}
        <div className="flex items-center justify-between mb-6">
          <div className="lg:hidden">
            <Logo size="md" />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            {!inPhonePreview && (
              <button
                type="button"
                onClick={() => setPhoneViewOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-bg hover:border-primary/40 text-xs font-bold text-text transition-colors shadow-sm"
                title="Open Android Phone View"
              >
                <Smartphone className="w-3.5 h-3.5 text-primary" />
                <span>Phone View</span>
              </button>
            )}
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </div>

        {/* Compact Mobile Obsidian Hero Card */}
        <div className="lg:hidden mb-6 p-4 rounded-2xl bg-[#0B1120] border border-slate-800 text-white space-y-2.5 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Live Ledger Preview
            </span>
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800/60">
              Zero Paise Loss
            </span>
          </div>
          <p className="text-sm font-black leading-snug">
            Split bills down to the paise. <span className="text-emerald-400">Settle in 1 UPI tap.</span>
          </p>
          <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-800 text-slate-300">
            <span>Goa Villa • ₹16,400</span>
            <span className="text-emerald-400 font-bold">6 debts ➔ 1 UPI transfer</span>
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
