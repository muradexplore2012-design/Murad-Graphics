import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSiteSettings, DEFAULT_SITE_SETTINGS } from '../../services/api';
import { SiteSettings } from '../../types';
import { ShieldCheck, Phone, Mail, MapPin, Sparkles, Zap, Layers, Cpu, ArrowRight } from 'lucide-react';
import { useSEO } from '../../hooks/useSEO';

export const AboutPage: React.FC = () => {
  useSEO({
    title: 'About Us | Pixzen BD Digital Marketplace',
    description: 'Learn about Pixzen BD, our mission, digital graphic resources, software solutions and creative tools.',
    canonical: '/about'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      {/* Modern Digital Hero (Stroke Border Style) */}
      <div className="p-[1.5px] rounded-3xl bg-gradient-to-r from-purple-500/45 via-blue-500/45 to-cyan-500/45 shadow-sm">
        <div className="relative overflow-hidden rounded-[22.5px] bg-white text-slate-900 p-7 sm:p-10">
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-[11px] font-bold text-purple-700 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                Next-Gen Digital Marketplace
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                About{' '}
                <span className="bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 bg-clip-text text-transparent">
                  {settings.siteName || 'Pixzen BD'}
                </span>
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line max-w-2xl">
                {settings.aboutText}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-sm transition-all"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </div>

            {/* Compact Digital Metrics (Glass Effect) */}
            <div className="relative lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-2.5">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-200/40 via-blue-200/35 to-cyan-200/40 rounded-2xl blur-xl pointer-events-none" />
              <div className="relative p-3.5 rounded-2xl bg-purple-500/10 backdrop-blur-md border border-purple-300/50 shadow-xs">
                <div className="text-lg font-extrabold text-slate-900">100%</div>
                <div className="text-[11px] text-slate-600 font-medium">Verified Digital Files</div>
              </div>
              <div className="relative p-3.5 rounded-2xl bg-blue-500/10 backdrop-blur-md border border-blue-300/50 shadow-xs">
                <div className="text-lg font-extrabold text-blue-600">Instant</div>
                <div className="text-[11px] text-slate-600 font-medium">One-Click Cloud Access</div>
              </div>
              <div className="relative p-3.5 rounded-2xl bg-cyan-500/10 backdrop-blur-md border border-cyan-300/50 shadow-xs">
                <div className="text-lg font-extrabold text-purple-600">24/7</div>
                <div className="text-[11px] text-slate-600 font-medium">WhatsApp & Email Support</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Bento Highlights */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="group bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-200 hover:shadow-md transition-all">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-105 transition-transform">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">Editable Design Assets</h3>
          <p className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
            Production-ready AI, EPS, PSD & PNG templates crafted for creators & agencies.
          </p>
        </div>

        <div className="group bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-200 hover:shadow-md transition-all">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-105 transition-transform">
            <Cpu className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">Tested Software & Tools</h3>
          <p className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
            Clean, verified creative software and utilities with straightforward setup.
          </p>
        </div>

        <div className="group bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-200 hover:shadow-md transition-all">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-105 transition-transform">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">Fast & Secure Delivery</h3>
          <p className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
            Instant download links unlocked in your account right after order confirmation.
          </p>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  useSEO({
    title: 'Contact Support & Helpdesk | Pixzen BD',
    description: 'Get in touch with Pixzen BD support team via Phone, WhatsApp or Email for instant assistance with orders and files.',
    canonical: '/contact'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-4 sm:space-y-6">
      {/* Clean Centered Support Header */}
      <div className="text-center space-y-1.5 sm:space-y-2 max-w-xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Support Desk Online
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Contact Support
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Need help with your order, download link, or software setup? Reach out to our Dhaka team.
        </p>
      </div>

      {/* Distinct 2-Column Support Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-5 items-stretch">
        {/* Left: Direct Contact Channels */}
        <div className="md:col-span-7 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs space-y-2.5 sm:space-y-3 flex flex-col justify-center">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Direct Channels</h2>

          <a
            href={`tel:${settings.phone}`}
            className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 hover:border-blue-200 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 font-medium">Direct Phone</div>
              <div className="text-xs sm:text-sm font-bold text-slate-900">{settings.phone}</div>
            </div>
          </a>

          <a
            href={`mailto:${settings.email}`}
            className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 hover:bg-purple-50/70 border border-slate-200/70 hover:border-purple-200 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 font-medium">Support Email</div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 break-all">{settings.email}</div>
            </div>
          </a>

          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div className="w-10 h-10 rounded-xl bg-slate-200/70 text-slate-700 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 font-medium">Office Location</div>
              <div className="text-xs sm:text-sm font-bold text-slate-900">{settings.address}</div>
            </div>
          </div>
        </div>

        {/* Right: WhatsApp Instant Help Card */}
        <div className="md:col-span-5 bg-emerald-50/80 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-emerald-200/80 flex flex-col justify-between space-y-4 sm:space-y-5">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center shadow-xs">
              <img src="/whatsapp.webp" alt="WhatsApp" className="w-6 h-6 object-contain" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-emerald-950">Instant WhatsApp Help</h2>
              <p className="text-xs text-emerald-800/80 mt-1 leading-relaxed">
                Get quick assistance for order verification, Google Drive access, or installation help.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold text-emerald-700">
              ⚡ Usually replies in a few minutes
            </div>
            <a
              href={`https://wa.me/88${settings.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              <img src="/whatsapp.webp" alt="WhatsApp" className="w-4 h-4 rounded object-contain" />
              Chat on WhatsApp ({settings.whatsapp})
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LicensePolicyPage: React.FC = () => {
  useSEO({
    title: 'Commercial & Digital License Policy | Pixzen BD',
    description: 'Understand license terms for templates, digital downloads, software and creative assets on Pixzen BD.',
    canonical: '/license-policy'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900">Commercial & Digital License Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm prose prose-slate max-w-none text-sm text-slate-600 leading-relaxed whitespace-pre-line">
        {settings.defaultLicensePolicy}
      </div>
    </div>
  );
};

export const RefundPolicyPage: React.FC = () => {
  useSEO({
    title: 'Digital Refund Policy | Pixzen BD',
    description: 'Review the digital refund and customer satisfaction policy of Pixzen BD digital marketplace.',
    canonical: '/refund-policy'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900">Digital Refund Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm prose prose-slate max-w-none text-sm text-slate-600 leading-relaxed whitespace-pre-line">
        {settings.defaultRefundPolicy}
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  useSEO({
    title: 'Terms of Service | Pixzen BD',
    description: 'Read the terms of service, conditions and acceptable usage guidelines for Pixzen BD marketplace.',
    canonical: '/terms'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900">Terms of Service</h1>
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm prose prose-slate max-w-none text-sm text-slate-600 leading-relaxed whitespace-pre-line">
        {settings.defaultLicensePolicy || settings.termsAndConditions}
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  useSEO({
    title: 'Privacy Policy | Pixzen BD',
    description: 'Learn how Pixzen BD handles and protects your digital privacy, personal data, and account information.',
    canonical: '/privacy'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm prose prose-slate max-w-none text-sm text-slate-600 leading-relaxed whitespace-pre-line">
        {settings.privacyPolicy}
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  useSEO({
    title: 'Frequently Asked Questions (FAQ) | Pixzen BD',
    description: 'Find answers to common questions about downloads, payments, licenses, file formats, and software installation at Pixzen BD.',
    canonical: '/faq'
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  useEffect(() => { getSiteSettings().then(setSettings); }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold text-slate-900 text-center">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {settings.faqList?.map((faq: { question: string; answer: string }, i: number) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{faq.question}</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
