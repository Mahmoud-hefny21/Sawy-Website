import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { useLang } from './i18n';
import { useRouter } from './router';
import type { Settings } from './types';

// Public site settings from /api/settings, edited in the dashboard → Profile & Settings.
// The texts live only in the database; these blanks just keep the shape complete.
const blank = { ar: '', en: '' };
const EMPTY_SETTINGS: Settings = {
  profile: { tagline: blank, heroIntro: blank, aboutIntro: blank, portraitUrl: null, cvUrl: null },
  about: { biography: null, qualifications: [], appointments: [], experience: [], specializations: [], projects: [], awards: [] },
  home: { expertise: [], architectureIntro: blank, researchIntro: blank, researchImageUrl: null },
  diploma: { title: blank, intro: blank, notice: null, projectTitle: blank, projectText: null, videoUrl: null, videoPosterUrl: null },
  academy: { name: { ar: 'أكاديمية الصاوي', en: 'SAWI Academy' }, intro: blank, bookingIntro: blank, steps: [] },
  contact: { email: null, phone: null, whatsapp: null, location: null, social: [] },
};

/** Fills in any group or field the saved settings don't have yet. */
export const withDefaults = (s: Partial<Settings>): Settings => ({
  profile: { ...EMPTY_SETTINGS.profile, ...s.profile },
  about: { ...EMPTY_SETTINGS.about, ...s.about },
  home: { ...EMPTY_SETTINGS.home, ...s.home },
  diploma: { ...EMPTY_SETTINGS.diploma, ...s.diploma },
  academy: { ...EMPTY_SETTINGS.academy, ...s.academy },
  contact: { ...EMPTY_SETTINGS.contact, ...s.contact },
});

type Value = { settings: Settings; ready: boolean; reload: () => void };
const Ctx = createContext<Value>({ settings: EMPTY_SETTINGS, ready: false, reload: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ settings: EMPTY_SETTINGS, ready: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    api.settings().then(
      (s) => setState({ settings: withDefaults(s), ready: true }),
      () => setState((x) => ({ ...x, ready: true })), // unreachable API: show the page with what we have
    );
  }, [tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return <Ctx.Provider value={{ ...state, reload }}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);

/** Browser tab title: the page or item name, then the academy. */
export function usePageTitle(title: string | undefined) {
  const { tr } = useLang();
  const name = tr(useSettings().settings.academy.name);
  const { active } = useRouter();
  useEffect(() => { if (title && active) document.title = `${title} | ${name}`; }, [title, name, active]);
}
