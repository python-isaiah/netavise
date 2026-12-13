'use client';

import { motion, useScroll, useMotionValueEvent, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useModal } from '../context/ModalContext';
import NetaviseLogo from './NetaviseLogo';

type AuthUser = {
  businessName: string;
  email: string;
};

export default function Navbar() {
  const { scrollY } = useScroll();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const { openAuditModal } = useModal();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setIsScrolled(latest > 50);
  });

  // Check native session cookie whenever the route changes
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setUser(data.authenticated ? data.user : null);
        setAuthLoaded(true);
      })
      .catch(() => {
        if (active) setAuthLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const toggleMobileMenu = () => setIsMobileMenuOpen((prev) => !prev);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setIsMobileMenuOpen(false);
    window.location.href = '/';
  }

  return (
    <>
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 right-0 z-[100] flex justify-center mt-6 px-4"
      >
        <motion.div
          layout
          className={`flex items-center justify-between px-6 md:px-8 py-4 rounded-full border transition-all duration-500 ease-in-out backdrop-blur-xl ${
            isScrolled
              ? 'w-full max-w-4xl bg-black/80 border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.3)]'
              : 'w-full max-w-6xl bg-black/40 border-transparent shadow-none'
          }`}
        >
          <Link href="/" className="relative z-50">
            <NetaviseLogo />
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-300">
            <a href="/#how-it-works" className="hover:text-white transition-colors">
              How it Works
            </a>
            <a href="/#automations" className="hover:text-white transition-colors">
              Automations
            </a>
            <Link
              href="/demos"
              className="hover:text-teal-400 text-teal-500 font-semibold transition-colors flex items-center gap-1"
            >
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
              Live Demos
            </Link>
            <a href="/#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </div>

          {/* Desktop Native Auth & CTA */}
          <div className="hidden md:flex items-center gap-4 pl-4 border-l border-white/10">
            {authLoaded && !user && (
              <Link
                href="/login"
                className="hover:text-white text-gray-300 transition-colors font-semibold text-sm"
              >
                Client Login
              </Link>
            )}

            {authLoaded && user && (
              <div className="flex items-center gap-3">
                <Link
                  href="/portal"
                  className="bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-lg shadow-cyan-500/25"
                >
                  Command Center
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}

            <button
              onClick={openAuditModal}
              className="bg-white text-black px-5 py-2.5 rounded-full text-xs font-bold hover:bg-gray-200 hover:scale-105 transition-all active:scale-95 cursor-pointer"
            >
              Get Started
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={toggleMobileMenu}
            className="md:hidden text-white p-2 relative z-50 focus:outline-none cursor-pointer"
          >
            <div className="w-6 flex flex-col items-end gap-1.5">
              <motion.span
                animate={{ rotate: isMobileMenuOpen ? 45 : 0, y: isMobileMenuOpen ? 8 : 0 }}
                className="w-full h-0.5 bg-white block origin-left transition-all"
              />
              <motion.span
                animate={{ opacity: isMobileMenuOpen ? 0 : 1 }}
                className="w-4/5 h-0.5 bg-white block transition-all"
              />
              <motion.span
                animate={{
                  rotate: isMobileMenuOpen ? -45 : 0,
                  y: isMobileMenuOpen ? -8 : 0,
                  width: isMobileMenuOpen ? '100%' : '60%',
                }}
                className="h-0.5 bg-white block origin-left transition-all"
              />
            </div>
          </button>
        </motion.div>
      </motion.nav>

      {/* Full-Screen Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: '-100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '-100%' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[90] bg-[#050505]/95 backdrop-blur-3xl flex flex-col items-center justify-center px-6 md:hidden"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-teal-600/20 rounded-full blur-[100px] pointer-events-none" />

            <div className="flex flex-col items-center space-y-6 text-xl font-bold text-gray-300 relative z-10 w-full max-w-xs">
              <a
                href="/#how-it-works"
                onClick={toggleMobileMenu}
                className="hover:text-white transition-colors border-b border-white/5 w-full text-center pb-4"
              >
                How it Works
              </a>
              <a
                href="/#automations"
                onClick={toggleMobileMenu}
                className="hover:text-white transition-colors border-b border-white/5 w-full text-center pb-4"
              >
                Automations
              </a>
              <Link
                href="/demos"
                onClick={toggleMobileMenu}
                className="text-teal-400 hover:text-teal-300 transition-colors border-b border-white/5 w-full text-center pb-4 flex items-center justify-center gap-2"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
                Live Demos
              </Link>
              <a
                href="/#pricing"
                onClick={toggleMobileMenu}
                className="hover:text-white transition-colors border-b border-white/5 w-full text-center pb-4"
              >
                Pricing
              </a>

              {/* Mobile Native Auth */}
              {!user ? (
                <Link
                  href="/login"
                  onClick={toggleMobileMenu}
                  className="hover:text-white transition-colors border-b border-white/5 w-full text-center pb-4"
                >
                  Client Login
                </Link>
              ) : (
                <div className="flex flex-col items-center gap-3 border-b border-white/5 w-full pb-5">
                  <Link
                    href="/portal"
                    onClick={toggleMobileMenu}
                    className="w-full text-center bg-cyan-500 text-black py-2.5 rounded-xl text-base font-extrabold"
                  >
                    Command Center
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-sm text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                  >
                    Sign Out ({user.businessName})
                  </button>
                </div>
              )}

              <button
                onClick={() => {
                  toggleMobileMenu();
                  openAuditModal();
                }}
                className="w-full bg-gradient-to-r from-teal-500 to-blue-600 text-white py-4 rounded-full mt-4 text-lg shadow-[0_0_30px_rgba(20,184,166,0.3)] hover:scale-105 transition-transform cursor-pointer"
              >
                Book Your Audit
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}