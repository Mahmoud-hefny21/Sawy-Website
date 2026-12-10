import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Settings } from './types';

// Public site settings, loaded once from /api/settings. Editable in the dashboard → Profile & Settings.
export const DEFAULT_SETTINGS: Settings = {
  profile: {
    heroIntro: {
      ar: 'مساحة تلتقي فيها العمارة بالبحث العلمي والتأمل الفلسفي — عبر التدريس الجامعي، والمقررات التعليمية، والاستشارات المعمارية والمكانية.',
      en: 'Where architecture meets scientific research and philosophical reflection — through university teaching, educational programmes, and architectural and spatial consultancy.',
    },
    aboutIntro: {
      ar: 'معماري وباحث ومعلّم، يعمل عند تقاطع العمارة والبحث العلمي والتصميم الواعي والتعليم.',
      en: 'Architect, researcher and educator working where architecture, scientific research, conscious design and education meet.',
    },
    portraitUrl: null, cvUrl: null,
  },
  about: { biography: null, qualifications: [], appointments: [], experience: [], specializations: [] },
  contact: { email: null, phone: null, whatsapp: null, location: null, social: [] },
};

const Ctx = createContext<{ settings: Settings; reload: () => void }>({ settings: DEFAULT_SETTINGS, reload: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    api.settings().then(
      (s) => setSettings({
        profile: { ...DEFAULT_SETTINGS.profile, ...s.profile },
        about: { ...DEFAULT_SETTINGS.about, ...s.about },
        contact: { ...DEFAULT_SETTINGS.contact, ...s.contact },
      }),
      () => { /* keep defaults if the API is unreachable */ },
    );
  }, [tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return <Ctx.Provider value={{ settings, reload }}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
