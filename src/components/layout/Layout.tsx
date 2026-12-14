import React, { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNavigation } from './BottomNavigation';
import { getSiteSettings, DEFAULT_SITE_SETTINGS } from '../../services/api';
import { SiteSettings } from '../../types';

export const Layout: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hideWa, setHideWa] = useState(false);
  const footerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSiteSettings().then(setSettings);
  }, []);

  useEffect(() => {
    const checkOverlap = () => {
      if (!footerRef.current) return;
      const rect = footerRef.current.getBoundingClientRect();
      // Hide when the bottom bar of the footer (Design by Murad Rahman) enters the bottom of the viewport
      setHideWa(rect.bottom <= window.innerHeight + 60);
    };

    checkOverlap();
    window.addEventListener('scroll', checkOverlap, { passive: true });
    window.addEventListener('resize', checkOverlap);
    return () => {
      window.removeEventListener('scroll', checkOverlap);
      window.removeEventListener('resize', checkOverlap);
    };
  }, []);

  const waNumber = (settings.whatsapp || '01566088159').replace(/[^0-9]/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <div ref={footerRef}>
        <Footer />
      </div>
      <BottomNavigation />

      {/* Floating WhatsApp Support Button */}
      <a
        href={`https://wa.me/88${waNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title={`Chat on WhatsApp (${settings.whatsapp || '01566088159'})`}
        className={`fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 animate-wa-zoom transition-all duration-300 hover:scale-110 active:scale-95 ${
          hideWa ? 'opacity-100 scale-100 md:opacity-0 md:pointer-events-none md:scale-75' : 'opacity-100 scale-100'
        }`}
      >
        <img src="/whatsapp.webp" alt="WhatsApp" className="w-11 h-11 md:w-12 md:h-12 object-contain drop-shadow-md" />
      </a>
    </div>
  );
};
