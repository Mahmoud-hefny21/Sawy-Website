import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

// Minimal History-API router: clean URLs (/academy, /courses/islamic-patterns), no extra dependency.
type Loc = { path: string; search: URLSearchParams; hash: string };
const read = (): Loc => ({ path: location.pathname.replace(/\/+$/, '') || '/', search: new URLSearchParams(location.search), hash: location.hash.slice(1) });

/** One page in the browser's history: its place in the order, its address, and how far down it was scrolled when left. */
export type Entry = { n: number; loc: Loc; y: number };

// `active` is false for a page kept behind the open one (see Pages in App.tsx)
type Router = { loc: Loc; navigate: (to: string) => void; active: boolean };
const RouterCtx = createContext<Router>(null!);
const StackCtx = createContext<Entry[]>(null!);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Entry[]>(() => [{ n: history.state?.n ?? 0, loc: read(), y: 0 }]);
  const now = useRef(stack); // the latest value for event handlers
  const left = useRef(new Map<number, number>()); // scroll of pages left by going back, for the Forward button
  const go = (next: Entry[]) => { now.current = next; setStack(next); };
  const top = stack[stack.length - 1];

  useEffect(() => {
    const onPop = () => {
      const s = now.current, cur = s[s.length - 1], { n, y = 0 } = history.state ?? {};
      if (n == null || n === cur.n) return go([...s.slice(0, -1), { ...cur, loc: read() }]); // a plain #link inside the page
      left.current.set(cur.n, scrollY);
      const i = s.findIndex((e) => e.n === n);
      if (i >= 0) return go(s.slice(0, i + 1));
      const entry = { n, loc: read(), y: left.current.get(n) ?? y };
      go(n > cur.n ? [...s, entry] : [entry]);
    };
    // The router restores the scroll itself, in the same frame as the page. On reload the browser does it.
    const onHide = () => { history.scrollRestoration = 'auto'; };
    addEventListener('popstate', onPop);
    addEventListener('pagehide', onHide);
    return () => { removeEventListener('popstate', onPop); removeEventListener('pagehide', onHide); };
  }, []);

  const shown = useRef(top.n);
  useLayoutEffect(() => {
    if (shown.current !== top.n) window.scrollTo({ top: top.y, behavior: 'instant' });
    shown.current = top.n;
  }, [top.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const navigate = (to: string) => {
    const s = now.current, cur = s[s.length - 1], y = scrollY;
    history.scrollRestoration = 'manual';
    const path = new URL(to, location.href).pathname.replace(/\/+$/, '') || '/';
    if (path === cur.loc.path) { // another tab of the same page: Back leaves the page, it does not step through its tabs
      history.replaceState({ n: cur.n, y }, '', to);
      const loc = read();
      go([...s.slice(0, -1), { ...cur, loc }]);
      if (!loc.hash) window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    history.replaceState({ n: cur.n, y }, '');
    history.pushState({ n: cur.n + 1, y: 0 }, '', to);
    go([...s.slice(0, -1), { ...cur, y }, { n: cur.n + 1, loc: read(), y: 0 }]);
  };
  return <StackCtx.Provider value={stack}><RouterCtx.Provider value={{ loc: top.loc, navigate, active: true }}>{children}</RouterCtx.Provider></StackCtx.Provider>;
}

export const useRouter = () => useContext(RouterCtx);
export const useStack = () => useContext(StackCtx);

/** Gives a page its own address, so a page kept in the background does not follow the address bar. */
export function PageRouter({ loc, active, children }: { loc: Loc; active: boolean; children: ReactNode }) {
  const { navigate } = useRouter();
  return <RouterCtx.Provider value={{ loc, navigate, active }}>{children}</RouterCtx.Provider>;
}

/** Open tab kept in the address (/academy#diploma), so links can open it and Back from another page returns to it. `alias` = the tab to open when the address names something inside it. */
export function useHashTab(ids: string[], alias?: string): [active: string, open: (id: string) => void] {
  const { loc, navigate } = useRouter();
  const id = alias ?? loc.hash;
  return [ids.includes(id) ? id : ids[0], (id) => navigate(`#${id}`)];
}

/** Match "/courses/:slug" against a path; returns params or null. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/'), a = path.split('/');
  if (p.length !== a.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) { try { params[p[i].slice(1)] = decodeURIComponent(a[i]); } catch { return null; } } // broken %-codes: page not found
    else if (p[i] !== a[i]) return null;
  }
  return params;
}

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { navigate } = useRouter();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...rest} />;
}
