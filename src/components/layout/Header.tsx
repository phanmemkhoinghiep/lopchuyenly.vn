import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, LogOut, Home, Newspaper } from 'lucide-react';
import LogoChuyenLy from '../shared/LogoChuyenLy';
import { tokens } from '@/styles/tokens';
import { useAuth } from '@/lib/auth';

// Nav items — tab đầu tiên dùng icon (không text), các tab sau dùng text label
const NAV_ITEMS: Array<{ to: string; label?: string; icon?: 'home' | 'news' }> = [
  { to: '/', icon: 'home' },
  { to: '/tin-tuc', label: 'Tin tức' },
  { to: '/su-kien', label: 'Sự kiện' },
  { to: '/ky-uc', label: 'Ký Ức' },
  { to: '/ky-yeu', label: 'Kỷ Yếu' },
  { to: '/he-quy-chieu', label: 'Hệ Quy Chiếu' },
  { to: '/lien-he', label: 'Liên Hệ' },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const location = useLocation();
  const { user, loading, signIn, signOutUser } = useAuth();

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signIn();
    } catch (e: any) {
      setAuthError(e?.message || 'Đăng nhập thất bại');
    }
  };

  const handleLogout = async () => {
    if (!confirm('Bạn có chắc muốn đăng xuất không?')) return;
    await signOutUser();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-paper/95 border-b border-paper-deep"
      style={{ boxShadow: '0 1px 0 rgba(217, 195, 154, 1), 0 6px 18px -10px rgba(107, 91, 71, 0.35)' }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-[60px] md:h-[72px] flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 group shrink-0" onClick={() => setMobileOpen(false)}>
          <LogoChuyenLy size={48} className="shrink-0" />
          <span className="font-serif text-navy text-sm sm:text-base md:text-lg font-bold tracking-wide whitespace-nowrap">
            {tokens.event.className.split(/\s(?=\d)/)[0]}
            <span className="text-base sm:text-xl md:text-2xl text-red ml-1.5">
              {tokens.event.className.match(/\d.+/)?.[0]}
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.icon === 'home' ? 'Trang chủ' : item.label}
              title={item.icon === 'home' ? 'Trang chủ' : item.label}
              className={`relative font-serif text-[15px] py-2 transition-colors group flex items-center gap-1.5 ${
                location.pathname === item.to ? 'text-red' : 'text-navy hover:text-red'
              }`}
            >
              {item.icon === 'home' && <Home className="w-[18px] h-[18px]" />}
              {item.icon === 'news' && <Newspaper className="w-[18px] h-[18px]" />}
              {item.label && <span>{item.label}</span>}
              <span
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-red origin-left transition-transform duration-300 ${
                  location.pathname === item.to ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                }`}
                style={{ borderRadius: '2px', transformOrigin: 'left' }}
              />
            </Link>
          ))}
        </nav>

        {/* Login / Logout button */}
        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-paper-dark/30 rounded">
                {user.photoURL && (
                  <img src={user.photoURL} alt="" className="w-6 h-6 rounded-full" />
                )}
                <span className="font-serif text-navy text-sm font-bold">
                  {user.displayName || user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 bg-paper text-navy font-serif font-bold rounded border border-navy/30 hover:bg-paper-dark transition-colors text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors text-sm disabled:opacity-50"
              style={{ boxShadow: tokens.shadow.paper }}
              title={authError || 'Đăng nhập bằng Google'}
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Đang tải...' : 'Đăng nhập'}</span>
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
            className="w-10 h-10 flex flex-col items-center justify-center gap-1.5 border border-navy/30 rounded hover:bg-navy/5"
          >
            <span className="block w-5 h-0.5 bg-navy transition-transform" style={{ transform: mobileOpen ? 'rotate(45deg) translate(3px, 3px)' : 'none' }} />
            <span className="block w-5 h-0.5 bg-navy transition-opacity" style={{ opacity: mobileOpen ? 0 : 1 }} />
            <span className="block w-5 h-0.5 bg-navy transition-transform" style={{ transform: mobileOpen ? 'rotate(-45deg) translate(3px, -3px)' : 'none' }} />
          </button>
        </div>
      </div>

      {authError && (
        <div className="bg-red/10 border-b border-red/30 text-red text-xs px-4 py-1 text-center">
          {authError}
        </div>
      )}

      {/* Mobile nav */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden fixed inset-0 top-[60px] bg-navy/40 z-30"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden fixed top-[60px] right-0 bottom-0 w-[78%] max-w-[320px] bg-paper z-40 shadow-2xl overflow-y-auto"
              aria-label="Menu mobile"
            >
              <div className="h-2 w-full" style={{ background: `repeating-linear-gradient(90deg, ${tokens.color.bgPaperDark} 0 4px, transparent 4px 8px)` }} />
              <div className="px-5 py-6 space-y-1">
                <p className="font-stamp text-[10px] text-ink-muted uppercase tracking-[0.3em] mb-3">// điều hướng</p>
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    aria-label={item.icon === 'home' ? 'Trang chủ' : item.label}
                    title={item.icon === 'home' ? 'Trang chủ' : item.label}
                    className={`flex items-center gap-2 px-3 py-3 font-serif text-lg border-b border-paper-deep/50 ${
                      location.pathname === item.to ? 'text-red' : 'text-navy'
                    }`}
                  >
                    {item.icon === 'home' && <Home className="w-5 h-5" />}
                    {item.icon === 'news' && <Newspaper className="w-5 h-5" />}
                    {item.label && <span>{item.label}</span>}
                  </Link>
                ))}
                {user ? (
                  <button
                    type="button"
                    onClick={() => { setMobileOpen(false); handleLogout(); }}
                    className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 bg-paper text-navy font-serif font-bold rounded border border-navy/30 hover:bg-paper-dark transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất ({user.displayName || user.email})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setMobileOpen(false); handleLogin(); }}
                    disabled={loading}
                    className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{loading ? 'Đang tải...' : 'Đăng nhập Google'}</span>
                  </button>
                )}
                <div className="mt-6 px-3">
                  <p className="font-handwriting text-ink-muted text-base">Mãi hòa ca một lần nữa.</p>
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}