import { Category, Product, ProductType } from '../types';

export interface CategorySpecProfile {
  key: string;
  label: string;
  defaultProductType: ProductType;
  formatOptions: string[];
  defaultFormats: string[];
  fallbackFormatsLabel: string;
  compatibilityLabel: string;
  compatibilityOptions: string[];
  defaultCompatibility: string;
  formatCompatibilityMap: Record<string, string>;
  versionLabel: string;
  versionPlaceholder: string;
  fileSizePlaceholder: string;
  helperHint: string;
}

const GLOBAL_FORMAT_COMPATIBILITY_MAP: Record<string, string> = {
  EPS: 'Adobe Illustrator',
  AI: 'Adobe Illustrator',
  PSD: 'Adobe Photoshop',
  ABR: 'Adobe Photoshop (CS6 / CC+)',
  CDR: 'CorelDRAW',
  PDF: 'Adobe Illustrator, Adobe Acrobat',
  SVG: 'Adobe Illustrator, Figma, Canva',
  PNG: 'Adobe Photoshop, Illustrator, Canva & Mobile',
  JPG: 'All Image Editors & Design Tools',
  OTF: 'Windows, Mac, Photoshop, Illustrator, MS Word',
  TTF: 'Windows, Mac, Photoshop, Illustrator, MS Word',
  WOFF: 'Web Browsers, Figma, CSS',
  PRPROJ: 'Adobe Premiere Pro',
  AEP: 'Adobe After Effects',
  MOGRT: 'Adobe Premiere Pro',
  CUBE: 'Premiere Pro, After Effects, DaVinci Resolve',
  EXE: 'Windows 10 / 11 (64-bit)',
  MSI: 'Windows 10 / 11 (64-bit)',
  Portable: 'Windows 10 / 11 (64-bit)',
  'Setup.exe': 'Windows 10 / 11 (64-bit PC)',
  Repack: 'Windows 10 / 11 (64-bit PC)',
  'Pre-Installed': 'Windows 10 / 11 (64-bit PC)',
  ISO: 'Windows 10 / 11 (64-bit)',
  DMG: 'macOS (Apple Silicon / Intel)',
  APK: 'Android',
};

const CATEGORY_PROFILES: Record<string, CategorySpecProfile> = {
  design_resources: {
    key: 'design_resources',
    label: 'Design Resources',
    defaultProductType: 'graphic_resource',
    formatOptions: ['EPS', 'PSD', 'AI', 'CDR', 'PDF', 'SVG', 'PNG', 'ZIP'],
    defaultFormats: ['EPS'],
    fallbackFormatsLabel: 'AI / EPS / PSD (Editable Source)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Illustrator',
      'Adobe Photoshop',
      'Adobe Illustrator & Photoshop',
      'CorelDRAW',
      'Canva / Figma / Web',
    ],
    defaultCompatibility: 'Adobe Illustrator, Adobe Photoshop',
    formatCompatibilityMap: {
      EPS: 'Adobe Illustrator',
      AI: 'Adobe Illustrator',
      PSD: 'Adobe Photoshop',
      CDR: 'CorelDRAW',
      PDF: 'Adobe Illustrator, Adobe Acrobat',
      SVG: 'Adobe Illustrator, Figma, Canva',
      PNG: 'Adobe Photoshop, Illustrator, Canva',
    },
    versionLabel: 'Software Version',
    versionPlaceholder: 'e.g. CC / CS6+ Editable',
    fileSizePlaceholder: 'e.g. 25 MB',
    helperHint:
      'ফরম্যাট (যেমন EPS বা PSD) সিলেক্ট করলে Compatibility স্বয়ংক্রিয়ভাবে Adobe Illustrator বা Adobe Photoshop সেট হয়ে যাবে।',
  },
  software_tools: {
    key: 'software_tools',
    label: 'Software Tools Collection',
    defaultProductType: 'software',
    formatOptions: ['EXE', 'ZIP', 'RAR', 'MSI', 'Portable', 'ISO', 'DMG', 'APK'],
    defaultFormats: ['EXE', 'ZIP'],
    fallbackFormatsLabel: 'EXE / ZIP / RAR (Installer)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Windows 10 / 11 (64-bit)',
      'Windows 7 / 8 / 10 / 11',
      'Windows & macOS',
      'macOS (Apple Silicon / Intel)',
      'Android',
    ],
    defaultCompatibility: 'Windows 10 / 11 (64-bit)',
    formatCompatibilityMap: {
      EXE: 'Windows 10 / 11 (64-bit)',
      MSI: 'Windows 10 / 11 (64-bit)',
      Portable: 'Windows 10 / 11 (64-bit)',
      ISO: 'Windows 10 / 11 (64-bit)',
      DMG: 'macOS (Apple Silicon / Intel)',
      APK: 'Android',
    },
    versionLabel: 'Version',
    versionPlaceholder: 'e.g. v2026 / Full Version',
    fileSizePlaceholder: 'e.g. 450 MB',
    helperHint:
      'সফটওয়্যার ফাইল ফরম্যাট (EXE, Portable, DMG, APK) এবং কোন অপারেটিং সিস্টেমে কাজ করবে তা সিলেক্ট করুন।',
  },
  pc_games: {
    key: 'pc_games',
    label: 'PC Games Collection',
    defaultProductType: 'game',
    formatOptions: ['RAR', 'ZIP', 'ISO', 'Setup.exe', 'Repack', 'Pre-Installed'],
    defaultFormats: ['RAR', 'Setup.exe'],
    fallbackFormatsLabel: 'RAR / ISO / Setup.exe',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Windows 10 / 11 (64-bit PC)',
      'Windows 7 / 8 / 10 / 11 (64-bit PC)',
      'PC (Offline / Single Player)',
      'PC (Keyboard & Controller)',
    ],
    defaultCompatibility: 'Windows 10 / 11 (64-bit PC)',
    formatCompatibilityMap: {
      'Setup.exe': 'Windows 10 / 11 (64-bit PC)',
      ISO: 'Windows 10 / 11 (64-bit PC)',
      Repack: 'Windows 10 / 11 (64-bit PC)',
      'Pre-Installed': 'Windows 10 / 11 (64-bit PC)',
    },
    versionLabel: 'Game Version / Edition',
    versionPlaceholder: 'e.g. Full Version / v1.0',
    fileSizePlaceholder: 'e.g. 12.5 GB',
    helperHint:
      'পিসি গেমের ফাইল ফরম্যাট (RAR, ISO, Repack, Pre-Installed) ও Windows রিকোয়ারমেন্ট সিলেক্ট করুন।',
  },
  photoshop_brushes: {
    key: 'photoshop_brushes',
    label: 'Photoshop Brushes',
    defaultProductType: 'graphic_resource',
    formatOptions: ['ABR', 'ZIP', 'RAR', 'PNG', 'PSD'],
    defaultFormats: ['ABR'],
    fallbackFormatsLabel: 'ABR (Photoshop Brush)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Photoshop (CS6 / CC+)',
      'Adobe Photoshop (Windows & Mac)',
      'Adobe Photoshop & Photopea',
    ],
    defaultCompatibility: 'Adobe Photoshop (CS6 / CC+)',
    formatCompatibilityMap: {
      ABR: 'Adobe Photoshop (CS6 / CC+)',
      PSD: 'Adobe Photoshop',
      PNG: 'Adobe Photoshop, Canva & Any Editor',
    },
    versionLabel: 'Photoshop Version',
    versionPlaceholder: 'e.g. CS6 / CC 2020+',
    fileSizePlaceholder: 'e.g. 18 MB',
    helperHint:
      'Photoshop Brushes সাধারণত ABR ফরম্যাটে হয় এবং Adobe Photoshop-এ ব্যবহার করা যায়।',
  },
  png_pack: {
    key: 'png_pack',
    label: 'PNG Pack',
    defaultProductType: 'graphic_resource',
    formatOptions: ['PNG', 'ZIP', 'RAR', 'PSD', 'SVG'],
    defaultFormats: ['PNG'],
    fallbackFormatsLabel: 'PNG (High-Res Transparent)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Photoshop, Illustrator, Canva & Mobile',
      'All Design Software & Video Editors',
      'Photoshop, Pixellab, PicsArt & Canva',
    ],
    defaultCompatibility: 'Adobe Photoshop, Illustrator, Canva & Mobile',
    formatCompatibilityMap: {
      PNG: 'Adobe Photoshop, Illustrator, Canva & Mobile',
      PSD: 'Adobe Photoshop',
      SVG: 'Adobe Illustrator, Figma, Canva',
    },
    versionLabel: 'Resolution / Quality',
    versionPlaceholder: 'e.g. 300 DPI Transparent',
    fileSizePlaceholder: 'e.g. 85 MB',
    helperHint:
      'PNG Pack-এর ফরম্যাট এবং কোন কোন ডিজাইন অ্যাপ/সফটওয়্যারে ব্যবহার করা যাবে তা সিলেক্ট করুন।',
  },
  fonts: {
    key: 'fonts',
    label: 'Fonts',
    defaultProductType: 'font',
    formatOptions: ['OTF', 'TTF', 'WOFF', 'ZIP'],
    defaultFormats: ['OTF', 'TTF'],
    fallbackFormatsLabel: 'OTF / TTF (Installable Font)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Windows, Mac, Photoshop, Illustrator, MS Word',
      'Windows, Mac & Web (CSS)',
      'All Design & Office Software',
    ],
    defaultCompatibility: 'Windows, Mac, Photoshop, Illustrator, MS Word',
    formatCompatibilityMap: {
      OTF: 'Windows, Mac, Photoshop, Illustrator, MS Word',
      TTF: 'Windows, Mac, Photoshop, Illustrator, MS Word',
      WOFF: 'Web Browsers, Figma, CSS',
    },
    versionLabel: 'Font Weights',
    versionPlaceholder: 'e.g. Regular, Bold, Italic',
    fileSizePlaceholder: 'e.g. 5 MB',
    helperHint: 'ফন্ট ফরম্যাট (OTF, TTF) ও সাপোর্টেড সফটওয়্যার সিলেক্ট করুন।',
  },
  mockups: {
    key: 'mockups',
    label: 'Mockups',
    defaultProductType: 'mockup',
    formatOptions: ['PSD', 'ZIP', 'RAR'],
    defaultFormats: ['PSD'],
    fallbackFormatsLabel: 'PSD (Smart Object)',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Photoshop (CS6 / CC+)',
      'Adobe Photoshop & Photopea',
    ],
    defaultCompatibility: 'Adobe Photoshop (CS6 / CC+)',
    formatCompatibilityMap: {
      PSD: 'Adobe Photoshop (CS6 / CC+)',
    },
    versionLabel: 'Photoshop Version',
    versionPlaceholder: 'e.g. CC 2018+',
    fileSizePlaceholder: 'e.g. 120 MB',
    helperHint: 'Mockup সাধারণত Smart Object সহ PSD ফরম্যাটে হয়।',
  },
  video_assets: {
    key: 'video_assets',
    label: 'Video / Editing Assets',
    defaultProductType: 'template',
    formatOptions: ['PRPROJ', 'AEP', 'MOGRT', 'CUBE', 'MP4', 'ZIP'],
    defaultFormats: ['PRPROJ', 'MOGRT'],
    fallbackFormatsLabel: 'PRPROJ / AEP / MOGRT / MP4',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Premiere Pro',
      'Adobe After Effects',
      'Premiere Pro, After Effects & DaVinci Resolve',
      'CapCut, Premiere Pro & Filmora',
    ],
    defaultCompatibility: 'Adobe Premiere Pro, After Effects',
    formatCompatibilityMap: {
      PRPROJ: 'Adobe Premiere Pro',
      AEP: 'Adobe After Effects',
      MOGRT: 'Adobe Premiere Pro',
      CUBE: 'Premiere Pro, After Effects, DaVinci Resolve',
      MP4: 'All Video Editors (Premiere, CapCut, Filmora)',
    },
    versionLabel: 'Software Version',
    versionPlaceholder: 'e.g. CC 2022+',
    fileSizePlaceholder: 'e.g. 350 MB',
    helperHint: 'ভিডিও টেমপ্লেট বা ইফেক্টের ফরম্যাট ও এডিটিং সফটওয়্যার সিলেক্ট করুন।',
  },
  subscriptions: {
    key: 'subscriptions',
    label: 'Subscriptions & Accounts',
    defaultProductType: 'subscription',
    formatOptions: ['Account Access', 'License Key', 'Invite Link', 'Redeem Code'],
    defaultFormats: ['Account Access'],
    fallbackFormatsLabel: 'Digital Access / Account',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Windows, Mac, iOS, Android, Web',
      'Web Browser & Mobile App',
      'Windows & Mac Desktop',
    ],
    defaultCompatibility: 'Windows, Mac, iOS, Android, Web',
    formatCompatibilityMap: {
      'Account Access': 'Windows, Mac, iOS, Android, Web',
      'License Key': 'Windows, Mac',
      'Invite Link': 'Web Browser & Mobile App',
      'Redeem Code': 'Windows, Mac, iOS, Android, Web',
    },
    versionLabel: 'Plan / Duration',
    versionPlaceholder: 'e.g. 1 Year Pro Plan',
    fileSizePlaceholder: 'N/A (Cloud Access)',
    helperHint: 'সাবস্ক্রিপশন বা একাউন্ট এক্সেসের ধরন ও ডিভাইস সাপোর্ট সিলেক্ট করুন।',
  },
  general: {
    key: 'general',
    label: 'General Digital Resource',
    defaultProductType: 'other',
    formatOptions: ['EPS', 'PSD', 'AI', 'PNG', 'ABR', 'PDF', 'ZIP', 'RAR', 'EXE', 'APK'],
    defaultFormats: ['ZIP'],
    fallbackFormatsLabel: 'ZIP / Digital Download',
    compatibilityLabel: 'Compatibility',
    compatibilityOptions: [
      'Adobe Illustrator',
      'Adobe Photoshop',
      'Windows 10 / 11 (64-bit)',
      'Windows & Mac',
      'Android',
    ],
    defaultCompatibility: 'Windows, Mac',
    formatCompatibilityMap: GLOBAL_FORMAT_COMPATIBILITY_MAP,
    versionLabel: 'Version',
    versionPlaceholder: 'e.g. v1.0',
    fileSizePlaceholder: 'e.g. 50 MB',
    helperHint: 'প্রোডাক্টের ফাইল ফরম্যাট ও Compatibility সিলেক্ট করুন।',
  },
};

const normalizeText = (value?: string): string =>
  (value || '').toLowerCase().replace(/[_-]+/g, ' ').trim();

export function getCategorySpecProfile(
  categoryName?: string,
  categorySlug?: string,
  categoryObj?: Category | null
): CategorySpecProfile {
  const combined = `${normalizeText(categoryObj?.name || categoryName)} ${normalizeText(categoryObj?.slug || categorySlug)}`;

  let baseProfile: CategorySpecProfile = CATEGORY_PROFILES.general;

  if (/\b(brush|brushes|abr)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.photoshop_brushes;
  } else if (/\b(png|clipart|sticker|overlay)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.png_pack;
  } else if (/\b(game|games|gaming)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.pc_games;
  } else if (/\b(softwer|software|tool|tools|utility|app|apps)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.software_tools;
  } else if (/\b(desing|design|graphic|graphics|vector|template|templates|poster|flyer|banner|calendar|card)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.design_resources;
  } else if (/\b(font|fonts|typography)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.fonts;
  } else if (/\b(mockup|mockups)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.mockups;
  } else if (/\b(video|premiere|after effects|lut|motion|reel)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.video_assets;
  } else if (/\b(subscription|account|premium|ai tool|elevenlabs|canva)\b/.test(combined)) {
    baseProfile = CATEGORY_PROFILES.subscriptions;
  }

  // Merge any admin-customized presets saved on the Category document itself
  if (categoryObj) {
    const customFormats = categoryObj.formatOptions?.filter(Boolean);
    const customCompatOpts = categoryObj.compatibilityOptions?.filter(Boolean);
    const customDefaultFormats = categoryObj.defaultFormats?.filter(Boolean);
    const customDefaultCompat = categoryObj.defaultCompatibility?.trim();

    return {
      ...baseProfile,
      label: categoryObj.name || baseProfile.label,
      formatOptions: customFormats && customFormats.length > 0 ? customFormats : baseProfile.formatOptions,
      compatibilityOptions:
        customCompatOpts && customCompatOpts.length > 0 ? customCompatOpts : baseProfile.compatibilityOptions,
      defaultFormats:
        customDefaultFormats && customDefaultFormats.length > 0 ? customDefaultFormats : baseProfile.defaultFormats,
      fallbackFormatsLabel:
        customDefaultFormats && customDefaultFormats.length > 0
          ? customDefaultFormats.join(', ')
          : baseProfile.fallbackFormatsLabel,
      defaultCompatibility: customDefaultCompat || baseProfile.defaultCompatibility,
    };
  }

  return baseProfile;
}

export function deriveCompatibilityFromFormats(
  formats: string[],
  profile: CategorySpecProfile
): string {
  if (!formats || formats.length === 0) {
    return '';
  }

  const matchedApps: string[] = [];
  for (const fmt of formats) {
    const mapped =
      profile.formatCompatibilityMap[fmt] ??
      profile.formatCompatibilityMap[fmt.toUpperCase()] ??
      GLOBAL_FORMAT_COMPATIBILITY_MAP[fmt] ??
      GLOBAL_FORMAT_COMPATIBILITY_MAP[fmt.toUpperCase()] ??
      '';

    if (mapped) {
      // Split comma-only if needed or keep exact cleanly deduplicated label
      if (!matchedApps.includes(mapped)) {
        matchedApps.push(mapped);
      }
    }
  }

  if (matchedApps.length > 0) {
    // Avoid redundant duplicates like "Adobe Illustrator, Adobe Illustrator, Adobe Acrobat"
    const flattened: string[] = [];
    for (const entry of matchedApps) {
      if (entry.includes('(') || entry.includes('&')) {
        if (!flattened.includes(entry)) flattened.push(entry);
      } else {
        for (const part of entry.split(',').map((s) => s.trim()).filter(Boolean)) {
          if (!flattened.includes(part)) flattened.push(part);
        }
      }
    }
    return flattened.join(', ');
  }

  // Only container formats like ZIP / RAR were selected -> use category default compatibility
  return profile.defaultCompatibility;
}

export interface ResolvedProductSpecs {
  profile: CategorySpecProfile;
  formatsText: string;
  compatibilityLabel: string;
  compatibilityText: string;
  deliveryText: string;
  versionLabel: string;
}

export function getProductDisplaySpecs(
  product: Product,
  categoryObj?: Category | null
): ResolvedProductSpecs {
  const profile = getCategorySpecProfile(product.categoryName, categoryObj?.slug, categoryObj);

  const hasSavedFormats = Array.isArray(product.formats) && product.formats.length > 0;
  const formatsText = hasSavedFormats ? product.formats.join(', ') : profile.fallbackFormatsLabel;

  let compatibilityText = (product.compatibility || '').trim();
  if (!compatibilityText) {
    if (hasSavedFormats) {
      compatibilityText = deriveCompatibilityFromFormats(product.formats, profile);
    } else {
      compatibilityText = profile.defaultCompatibility;
    }
  }

  const deliveryText =
    product.deliveryMethod === 'google_drive'
      ? 'Google Drive Link / Instant Email'
      : product.deliveryMethod === 'subscription_access'
      ? 'Account / Access Credentials'
      : 'Direct Cloud Download';

  return {
    profile,
    formatsText,
    compatibilityLabel: profile.compatibilityLabel,
    compatibilityText,
    deliveryText,
    versionLabel: profile.versionLabel,
  };
}
