import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Menu, X, LogIn } from 'lucide-react';
import MarkLogo from '../../../components/common/MarkLogo';
import ThemeToggle from '../../../components/common/ThemeToggle';
import { scrollToSection } from './landingData';
import LandingSignInModal from './LandingSignInModal';

const NAV_ITEMS = [
  { id: 'overview', num: '01', label: 'Overview', mobileLabel: 'Overview' },
  { id: 'modules', num: '02', label: 'Modules', mobileLabel: 'Modules & Features' },
  { id: 'workflows', num: '03', label: 'Workflows', mobileLabel: 'Approval Workflows' },
  { id: 'security', num: '04', label: 'Security', mobileLabel: 'Multi-Company Architecture' },
  { id: 'roi-calculator', num: '05', label: 'ROI', mobileLabel: 'ROI Calculator' },
  { id: 'pricing', num: '06', label: 'Pricing', mobileLabel: 'Pricing Plans' },
];

export default function LandingNavbar({ isAuthenticated, onOpenSignIn }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('overview');
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  const navContainerRef = useRef(null);
  const navItemRefs = useRef({});
  const [underlineStyle, setUnderlineStyle] = useState({ left: 0, width: 0, opacity: 0 });

  const handleOpenSignIn = () => {
    if (typeof onOpenSignIn === 'function') {
      onOpenSignIn();
    } else {
      setSignInModalOpen(true);
    }
  };

  const updateUnderline = useCallback((sectionId) => {
    const container = navContainerRef.current;
    const activeEl = navItemRefs.current[sectionId];
    if (!container || !activeEl) return;
    setUnderlineStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      opacity: 1,
    });
  }, []);

  useEffect(() => {
    updateUnderline(activeSection);
  }, [activeSection, isScrolled, updateUnderline]);

  useEffect(() => {
    const onResize = () => updateUnderline(activeSection);
    window.addEventListener('resize', onResize, { passive: true });
    const timer = setTimeout(() => updateUnderline(activeSection), 120);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, [activeSection, updateUnderline]);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);
      const maxDocScroll = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxDocScroll > 0 ? Math.min(1, Math.max(0, y / maxDocScroll)) : 0);

      if (maxDocScroll > 0 && y >= maxDocScroll - 80) {
        setActiveSection('pricing');
        return;
      }

      let current = 'overview';
      for (const { id } of NAV_ITEMS) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 180) {
            current = id;
          }
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (e, targetId) => {
    scrollToSection(e, targetId);
    setActiveSection(targetId);
    setMobileMenuOpen(false);
  };

  const showAnnouncement = !isScrolled && !announcementDismissed;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40 w-full">
        {/* Top Utility Ticker Bar */}
        <div
          className={`relative bg-[#17191D] text-[#E5E7EB] text-[11px] px-8 sm:px-10 font-medium border-b border-[#343A43] flex items-center justify-center gap-2.5 transition-colors duration-300 overflow-hidden ${showAnnouncement ? 'max-h-10 py-1.5 opacity-100' : 'max-h-0 py-0 opacity-0 pointer-events-none border-b-0'
            }`}
        >
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#34B68A] font-bold shrink-0">
            30-Day Free Trial
          </span>
          <span className="text-[#343A43] hidden sm:inline">|</span>
          <span className="text-[#8B9BB4] truncate">
            Unified accounting, sales, procurement &amp; multi-warehouse inventory. No card required.
          </span>
          <Link
            to="/try-free"
            className="inline-flex items-center gap-0.5 text-[#E5E7EB] hover:text-[#34B68A] font-semibold shrink-0 transition-colors"
          >
            <span>Provision Workspace</span>
            <ArrowUpRight size={12} />
          </Link>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 p-1 text-[#8B9BB4] hover:text-white transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>

        {/* Main Architectural Command Bar */}
        <header
          className={`relative w-full transition-colors duration-300 border-b ${isScrolled
            ? 'bg-[#F6F8FA]/95 dark:bg-[#17191D]/95 border-[#CBD3DC] dark:border-[#343A43] shadow-[0_8px_28px_-12px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
            : 'bg-[#F6F8FA]/80 dark:bg-[#17191D]/80 border-[#CBD3DC]/75 dark:border-[#343A43]/70'
            }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
            {/* LEFT: Brand Lockup + Monospace Edition Tag */}
            <div className="flex items-center gap-3 shrink-0 group">
              <Link to="/" className="shrink-0">
                <MarkLogo
                  variant="auto"
                  alt="Nexmool Logo"
                  className="h-5 sm:h-6 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex items-center gap-2.5">
                <div className="flex flex-col leading-none">
                  <Link
                    to="/"
                    className="font-display font-bold text-lg sm:text-xl text-[#083828] dark:text-[#f6ead5] tracking-wider leading-none"
                  >
                    NEXMOOL ERP
                  </Link>
                  <span className="mt-0.5 text-[9px] font-medium tracking-wide text-[#6D7E8F] dark:text-[#8B9BB4] leading-none">
                    Powered by{' '}
                    <a
                      href="https://nexmool.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#083828] dark:hover:text-[#f6ead5] hover:underline transition-colors"
                    >
                      Nexmool
                    </a>
                  </span>
                </div>
                <span className="hidden sm:inline-block h-4 w-px bg-[#CBD3DC] dark:bg-[#343A43]" />
                <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6D7E8F] dark:text-[#8B9BB4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34B68A]" />
                  <span>v2.4 Cloud</span>
                </span>
              </div>
            </div>

            {/* CENTER: Numbered Editorial Navigation with Hairline Sliding Underline */}
            <nav
              ref={navContainerRef}
              aria-label="Primary sections"
              className="hidden lg:flex items-center relative h-full gap-1"
            >
              {/* Crisp Sliding Bottom Indicator */}
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[2px] bg-[#34B68A] pointer-events-none"
                style={{
                  width: `${underlineStyle.width}px`,
                  opacity: underlineStyle.opacity,
                  transform: `translate3d(${underlineStyle.left}px, 0, 0)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
                }}
              />

              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    ref={(el) => {
                      navItemRefs.current[item.id] = el;
                    }}
                    href={`#${item.id}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => handleNavClick(e, item.id)}
                    className={`group relative inline-flex items-center gap-1.5 px-3 h-full text-xs tracking-tight transition-colors duration-150 cursor-pointer ${isActive
                      ? 'text-[#344454] dark:text-white font-bold'
                      : 'text-[#475768] dark:text-[#8B9BB4] hover:text-[#344454] dark:hover:text-[#E5E7EB] font-medium'
                      }`}
                  >
                    <span
                      className={`font-mono text-[10px] transition-colors ${isActive
                        ? 'text-[#34B68A] font-bold'
                        : 'text-[#8B9BB4] dark:text-[#6D7E8F] group-hover:text-[#34B68A]'
                        }`}
                    >
                      {item.num}
                    </span>
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            {/* RIGHT: Utility & Action Controls */}
            <div className="hidden sm:flex items-center gap-2.5">
              <ThemeToggle size="sm" />
              <span className="h-5 w-px bg-[#CBD3DC] dark:bg-[#343A43]" />

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => navigate('/company-select')}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-[#344454] dark:bg-[#34B68A] hover:bg-[#283542] dark:hover:bg-[#2CA17A] text-white dark:text-[#17191D] text-xs font-bold tracking-tight transition-colors cursor-pointer"
                >
                  <span>Workspace</span>
                  <ArrowUpRight size={14} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleOpenSignIn}
                    className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-[#344454] dark:text-[#E5E7EB] hover:bg-[#E2E7EC] dark:hover:bg-[#22262C] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Sign In</span>
                  </button>

                  <Link
                    to="/try-free"
                    className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-[#344454] dark:bg-[#34B68A] hover:bg-[#283542] dark:hover:bg-[#2CA17A] text-white dark:text-[#17191D] text-xs font-bold tracking-tight transition-colors duration-150 shadow-xs group"
                  >
                    <span>Start Free Trial</span>
                    <ArrowUpRight size={14} className="text-[#34B68A] dark:text-[#17191D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Toggle Button */}
            <div className="lg:hidden flex items-center gap-1.5">
              <ThemeToggle size="sm" />
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={handleOpenSignIn}
                  className="px-3 h-8 rounded-lg text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] border border-[#CBD3DC] dark:border-[#343A43] hover:bg-[#E2E7EC] dark:hover:bg-[#22262C]"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#344454] dark:text-white hover:bg-[#E2E7EC] dark:hover:bg-[#22262C] transition-colors cursor-pointer"
                aria-label="Toggle Navigation Menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Flush Bottom Reading Progress Hairline */}
          <div className="h-[1.5px] w-full bg-transparent overflow-hidden">
            <div
              className="h-full bg-[#34B68A]/70 origin-left transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div aria-hidden="true"
              className="lg:hidden fixed inset-x-0 top-full mt-0 bottom-0 h-screen bg-black/60 backdrop-blur-sm z-40"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div
                className="bg-[#F6F8FA] dark:bg-[#17191D] border-b border-[#CBD3DC] dark:border-[#343A43] px-5 pt-4 pb-8 space-y-4 shadow-sm text-[#344454] dark:text-white"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => handleNavClick(e, item.id)}
                        className={`flex items-center justify-between py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${isActive
                          ? 'bg-[#E2E7EC] dark:bg-[#22262C] text-[#344454] dark:text-white font-bold border-l-2 border-[#34B68A]'
                          : 'text-[#344454] dark:text-[#D8DFE6] hover:bg-[#E2E7EC] dark:hover:bg-[#22262C]'
                          }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="font-mono text-[11px] text-[#34B68A]">{item.num}</span>
                          <span>{item.mobileLabel}</span>
                        </span>
                        <ArrowRight size={14} className="text-[#34B68A]" />
                      </a>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#CBD3DC] dark:border-[#343A43] space-y-2">
                  <Link
                    to="/try-free"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#344454] dark:bg-[#34B68A] text-white dark:text-[#17191D] text-xs font-bold transition-colors shadow-sm"
                  >
                    <span>Start 30-Day Free Trial</span>
                    <ArrowUpRight size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleOpenSignIn();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#F6F8FA] text-xs font-semibold hover:bg-[#E2E7EC] dark:hover:bg-[#22262C] transition-colors"
                  >
                    <LogIn size={14} className="text-[#34B68A]" />
                    <span>Sign In to Your Workspace</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* Sign In Modal */}
      <LandingSignInModal
        isOpen={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
      />
    </>
  );
}
