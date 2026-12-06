import React, { useState, useEffect } from 'react';
import { HelpCircle, X, ChevronDown, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';

export const HelpDrawer: React.FC<{ onReplayTour?: () => void }> = ({ onReplayTour }) => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Keyboard accessibility: Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const faqs = [
    { q: t('help.faq1Q'), a: t('help.faq1A') },
    { q: t('help.faq2Q'), a: t('help.faq2A') },
    { q: t('help.faq3Q'), a: t('help.faq3A') },
    { q: t('help.faq4Q'), a: t('help.faq4A') },
  ];

  return (
    <>
      {/* Floating "?" Button at bottom right */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed right-4 md:right-6 z-40 w-11 h-11 md:w-12 md:h-12 rounded-full bg-card border border-border text-primary shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center focus:outline-none focus:ring-4 focus:ring-primary/30 ${
          isAuthenticated ? 'bottom-36 md:bottom-6' : 'bottom-6'
        }`}
        title={t('help.button')}
        aria-label={t('help.button')}
      >
        <HelpCircle className="w-6 h-6" />
      </button>

      {/* Side Drawer Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md h-full bg-card border-l border-border shadow-2xl flex flex-col p-6 overflow-y-auto animate-in slide-in-from-right duration-200"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold text-text">{t('help.title')}</h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-muted hover:text-text hover:bg-bg transition-colors"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="py-4 space-y-6 flex-1">
              {/* Summary */}
              <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 text-sm text-text">
                <p className="leading-relaxed">{t('help.summary')}</p>
                {onReplayTour && (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      onReplayTour();
                    }}
                    className="mt-3 text-xs font-semibold text-primary hover:underline flex items-center gap-1.5"
                  >
                    ✨ {t('help.replayTour')}
                  </button>
                )}
              </div>

              {/* 5 Steps */}
              <div>
                <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-2.5">
                  {t('help.stepsTitle')}
                </h3>
                <div className="space-y-2 text-xs sm:text-sm text-muted">
                  <p className="p-2.5 rounded-xl bg-bg border border-border">{t('help.step1')}</p>
                  <p className="p-2.5 rounded-xl bg-bg border border-border">{t('help.step2')}</p>
                  <p className="p-2.5 rounded-xl bg-bg border border-border">{t('help.step3')}</p>
                  <p className="p-2.5 rounded-xl bg-bg border border-border">{t('help.step4')}</p>
                  <p className="p-2.5 rounded-xl bg-bg border border-border">{t('help.step5')}</p>
                </div>
              </div>

              {/* FAQs Accordion */}
              <div>
                <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-2.5">
                  {t('help.faqTitle')}
                </h3>
                <div className="space-y-2">
                  {faqs.map((faq, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-border overflow-hidden transition-colors"
                    >
                      <button
                        onClick={() => setOpenFaq(openFaq === index ? null : index)}
                        className="w-full text-left p-3 flex items-center justify-between text-xs sm:text-sm font-medium text-text bg-card hover:bg-bg transition-colors"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-muted transition-transform duration-200 shrink-0 ${
                            openFaq === index ? 'rotate-180 text-primary' : ''
                          }`}
                        />
                      </button>
                      {openFaq === index && (
                        <div className="p-3 pt-0 text-xs text-muted leading-relaxed bg-card">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Support */}
              <div className="pt-2 text-center">
                <a
                  href="mailto:support@evenly.in"
                  className="text-xs text-muted hover:text-primary transition-colors underline"
                >
                  {t('help.reportIssue')}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
