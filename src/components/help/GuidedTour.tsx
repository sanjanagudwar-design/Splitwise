import React from 'react';
import { Joyride, EVENTS, type Step, type EventData } from 'react-joyride';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';

interface GuidedTourProps {
  run: boolean;
  onFinish: () => void;
}

export const GuidedTour: React.FC<GuidedTourProps> = ({ run, onFinish }) => {
  const { t } = useTranslation();
  const { isDark } = useTheme();

  const steps: Step[] = [
    {
      target: '#tour-summary-cards',
      content: t('tour.step1'),
      placement: 'bottom',
    },
    {
      target: '#tour-groups-section',
      content: t('tour.step2'),
      placement: 'top',
    },
    {
      target: '#tour-settle-link',
      content: t('tour.step4'),
      placement: 'bottom',
    },
    {
      target: '#tour-lang-toggle',
      content: t('tour.step5'),
      placement: 'left',
    },
  ];

  const handleEvent = (data: EventData) => {
    if (data.type === EVENTS.TOUR_END) {
      onFinish();
    }
  };

  return (
    <Joyride
      steps={steps}
      run={run}
      continuous
      onEvent={handleEvent}
      options={{
        showProgress: true,
        primaryColor: 'var(--primary)',
        backgroundColor: isDark ? '#151B30' : '#FFFFFF',
        textColor: isDark ? '#E6EAF5' : '#0F172A',
        arrowColor: isDark ? '#151B30' : '#FFFFFF',
        overlayColor: 'rgba(0, 0, 0, 0.5)',
      }}
      styles={{
        tooltip: {
          backgroundColor: isDark ? '#151B30' : '#FFFFFF',
          color: isDark ? '#E6EAF5' : '#0F172A',
          borderRadius: '1rem',
          padding: '16px',
        },
        buttonPrimary: {
          backgroundColor: 'var(--primary)',
          borderRadius: '0.75rem',
          fontSize: '12px',
          fontWeight: 700,
          padding: '8px 16px',
          color: '#ffffff',
        },
        buttonBack: {
          color: 'var(--muted)',
          fontSize: '12px',
          fontWeight: 600,
          marginRight: '8px',
        },
        buttonSkip: {
          color: 'var(--muted)',
          fontSize: '12px',
          fontWeight: 600,
        },
      }}
    />
  );
};
