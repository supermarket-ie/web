'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation';
import { loadSession, clearSession } from '@/lib/session';
import { AgentMark } from '@/components/homepage/AgentMark';
import { CATALOGUE_CATEGORIES } from '@/lib/catalogue-categories';

const NAV_ITEMS = [
  {
    href: '/',
    label: 'Home',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11l9-8 9 8" />
        <path d="M5 10v10h14V10" />
      </svg>
    ),
    match: (p: string) => p === '/',
  },
  {
    href: '/list',
    label: 'My Shop',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
    match: (p: string) => p.startsWith('/list') && !p.startsWith('/list/request') && !p.startsWith('/list/share'),
  },
  {
    href: '/shop',
    label: 'Browse',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    ),
    match: (p: string) => p.startsWith('/shop') || p.startsWith('/browse'),
  },
  {
    href: '/dashboard/profile',
    label: 'Household',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
    match: (p: string) => p.startsWith('/dashboard/profile'),
  },
  {
    href: '/dashboard',
    label: 'Chats',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
      </svg>
    ),
    match: (p: string) => p === '/dashboard' || p.startsWith('/dashboard/chat'),
  },
];

const HIDDEN_ON = ['/blog', '/compare', '/deals', '/store', '/cost-of-weekly-shop', '/privacy', '/terms', '/contact', '/vendor', '/unsubscribe', '/list/request', '/list/share'];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The consumer UI v1 route group (served at existing URLs via src/proxy.ts) brings its own chrome. The pathname is
  // the visitor's URL, so the matched route segment is what identifies it.
  const segment = useSelectedLayoutSegment();
  const [listToken, setListToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = loadSession();
    const token = session?.token ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberate client-only state after mount
    setListToken(token);
    setReady(true);

    function handleSessionReady(e: Event) {
      const newToken = (e as CustomEvent<{ token: string }>).detail?.token ?? null;
      if (newToken && newToken !== token) {
        setListToken(newToken);
        setReady(true);
      }
    }
    window.addEventListener('sm:session-ready', handleSessionReady);
    return () => window.removeEventListener('sm:session-ready', handleSessionReady);
  }, [pathname]);

  const hideNav = HIDDEN_ON.some(p => pathname.startsWith(p));
  const showNav = ready && !!listToken && !hideNav;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menuOpen || !menu) return;
    menu.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktop = window.matchMedia('(min-width: 640px)');
    const closeOnDesktop = () => { if (desktop.matches) menu.close(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      menu.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [menuOpen]);

  useEffect(() => { menuRef.current?.close(); }, [pathname]);

  function signOut() {
    clearSession();
    window.location.href = '/';
  }

  function resolveHref(href: string) {
    return href === '/list' ? `/list?token=${encodeURIComponent(listToken!)}` : href;
  }

  // The consumer UI v1 preview (404 outside preview environments) brings its own header, navigation and footer.
  if (pathname.startsWith('/preview/ui') || segment === 'v1') return <>{children}</>;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-40 w-full border-b border-black/[0.05] bg-white/90 px-6 py-3.5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex flex-shrink-0 items-center gap-2.5" onClick={() => setMenuOpen(false)}>
            <AgentMark className="size-8" label="Supermarket.ie basket" />
            <span className="text-[28px] font-extrabold tracking-tight" style={{ color: '#132019', letterSpacing: '-0.02em' }}>
              supermarket<span style={{ color: '#168049' }}>.ie</span>
            </span>
          </Link>

          <div className="hidden sm:flex items-center gap-4">
            {!showNav && !hideNav && (
              <Link href="/shop" className="text-sm font-semibold text-[#536058] transition-colors hover:text-[#132019]">
                Browse
              </Link>
            )}
            {ready && (
              showNav ? (
                <button onClick={signOut} className="text-sm font-medium text-[#536058] transition-colors hover:text-[#132019]">
                  Sign out
                </button>
              ) : (
                <Link href="/list/request" className="inline-flex items-center rounded-full bg-[#0b1710] px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-[1.02]">
                  Sign in
                </Link>
              )
            )}
          </div>

          <button type="button" className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[#132019] transition-opacity hover:opacity-70 sm:hidden"
            onClick={() => setMenuOpen(true)} aria-label="Menu" aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-haspopup="dialog">
            {menuOpen ? (
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        <dialog
          ref={menuRef}
          id="mobile-navigation"
          aria-labelledby="mobile-navigation-title"
          onClose={() => setMenuOpen(false)}
          onClick={event => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setMenuOpen(false);
          }}
          className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[calc(100%_-_1.5rem)] max-w-[380px] border-0 bg-[#fcfdfb] p-0 text-[#132019] shadow-2xl backdrop:bg-[#122018]/35 backdrop:backdrop-blur-[2px]"
        >
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between border-b border-[#e5ece6] px-5 py-3">
              <h2 id="mobile-navigation-title" className="text-lg font-bold tracking-tight">Explore Supermarket.ie</h2>
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#536058] hover:bg-[#edf4ee] focus-visible:outline-2 focus-visible:outline-[#168049]">
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" d="m6 6 12 12M6 18 18 6" /></svg>
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <Link href="/" onClick={() => setMenuOpen(false)} className="mb-5 flex min-h-12 items-center gap-3 rounded-xl bg-[#eaf5ed] px-3 font-semibold text-[#21603b]">
                <AgentMark className="size-7" /> Your agent
              </Link>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.1em] text-[#6d7c71]">Browse by category</h3>
              <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
                {CATALOGUE_CATEGORIES.map(category => (
                  <li key={category.slug}>
                    <Link href={`/shop/${category.slug}`} aria-current={pathname === `/shop/${category.slug}` ? 'page' : undefined} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-lg px-2 py-2 text-sm font-medium hover:bg-[#edf4ee] focus-visible:outline-2 focus-visible:outline-[#168049] aria-[current=page]:bg-[#eaf5ed] aria-[current=page]:text-[#21603b]">
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/shop" onClick={() => setMenuOpen(false)} className="mt-4 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-[#21603b] underline underline-offset-4">View all categories</Link>
            </nav>
            {ready && <div className="shrink-0 border-t border-[#e5ece6] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {showNav ? <button type="button" onClick={() => { setMenuOpen(false); signOut(); }} className="min-h-11 w-full rounded-full border border-[#dbe5dd] px-5 text-sm font-semibold">Sign out</button> : <Link href="/list/request" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center justify-center rounded-full bg-[#122018] px-5 text-sm font-semibold text-white">Sign in / register</Link>}
            </div>}
          </div>
        </dialog>
      </header>

      <div className="flex flex-1">
        {showNav && (
          <aside className="hidden md:flex flex-col flex-shrink-0 sticky top-[57px] self-start h-[calc(100vh-57px)]"
            style={{ width: 220, background: 'linear-gradient(180deg, rgba(229,247,235,0.92), rgba(246,250,247,0.82))', borderRight: '1px solid rgba(0,106,53,0.07)', backdropFilter: 'blur(18px)' }}>
            <nav className="flex flex-col gap-1 px-3 pt-5 pb-2 flex-1 overflow-y-auto">
              {NAV_ITEMS.map(item => {
                const active = item.match(pathname);
                return (
                  <Link key={item.href} href={resolveHref(item.href)}
                    className="sidebar-nav-item" data-active={active ? 'true' : 'false'}
                    style={{ textDecoration: 'none' }}>
                    <span className="sidebar-nav-icon">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div style={{ borderTop: '1px solid rgba(0,106,53,0.08)', padding: '8px 12px' }}>
              <button onClick={signOut} className="sidebar-nav-item"
                style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                <span className="sidebar-nav-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </span>
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        )}

        <div className={`flex-1 min-w-0 ${showNav ? 'pb-20 md:pb-0' : ''}`}>
          {children}
        </div>
      </div>

      <footer className="py-12 px-6" style={{ background: 'var(--inverse-surface)', color: 'var(--inverse-on-surface)' }}>
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
            <Link href="/" className="font-extrabold text-xl" style={{ color: 'var(--inverse-on-surface)', letterSpacing: '-0.02em' }}>
              supermarket<span style={{ color: 'var(--primary-container)' }}>.ie</span>
            </Link>
            <nav className="flex gap-6 text-sm" style={{ color: 'rgba(249,246,245,0.5)' }}>
              <Link href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
              <Link href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
              <Link href="/contact-us" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
              <Link href="/vendor" style={{ color: 'inherit', textDecoration: 'none' }}>For vendors</Link>
            </nav>
          </div>
          <p className="text-center text-xs" style={{ color: 'rgba(249,246,245,0.35)' }}>
            © {new Date().getFullYear()} supermarket.ie — your household shopping agent for Ireland
          </p>
        </div>
      </footer>

      {showNav && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex"
          style={{ background: '#1C2B22', borderTop: '1px solid rgba(107,254,156,0.2)', height: 64, paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {NAV_ITEMS.map(item => {
            const active = item.match(pathname);
            return (
              <Link key={item.href} href={resolveHref(item.href)}
                className="flex-1 flex flex-col items-center justify-center gap-1 relative"
                style={{ textDecoration: 'none' }}>
                {active && (
                  <span className="absolute top-1.5 left-1/2 -translate-x-1/2 rounded-full"
                    style={{ width: 32, height: 3, background: '#6BFE9C' }} />
                )}
                <span style={{ color: active ? '#6BFE9C' : 'rgba(255,255,255,0.65)', marginTop: active ? 4 : 0 }}>
                  {item.icon}
                </span>
                <span style={{
                  fontSize: 11,
                  fontWeight: active ? 700 : 500,
                  color: active ? '#ffffff' : 'rgba(255,255,255,0.65)',
                  letterSpacing: '-0.01em',
                }}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      <style>{`
        .sidebar-nav-item {
          display: flex; align-items: center; gap: 8px;
          margin: 0; padding: 10px 12px; border-radius: 12px;
          font-size: 14px; font-weight: 500; color: var(--on-background);
          letter-spacing: -0.01em; transition: background 0.1s; line-height: 1.4;
        }
        .sidebar-nav-item:hover { background: rgba(255,255,255,0.58); color: var(--primary); }
        .sidebar-nav-item[data-active="true"] { background: rgba(255,255,255,0.9); color: var(--primary); font-weight: 700; box-shadow: 0 8px 22px rgba(29,73,45,0.08); }
        .sidebar-nav-icon {
          display: flex; align-items: center; justify-content: center;
          width: 18px; height: 18px; flex-shrink: 0; opacity: 0.72; color: currentColor;
        }
        .sidebar-nav-item[data-active="true"] .sidebar-nav-icon,
        .sidebar-nav-item:hover .sidebar-nav-icon { opacity: 1; }
      `}</style>
    </div>
  );
}
