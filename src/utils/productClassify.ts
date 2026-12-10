import { Product } from '../types';

export type AssetKind = 'design' | 'templates' | 'software' | 'game';

export interface AssetKindMeta {
  kind: AssetKind;
  label: string;
  shortLabel: string;
  badgeClass: string;
  chipClass: string;
  slimPillClass: string;
  accentText: string;
}

/**
 * Normalizes common spelling typos in stored category names for clean storefront display.
 */
export function formatCategoryDisplayName(name?: string): string {
  if (!name) return '';
  return name
    .replace(/\bdesing\b/gi, (m) =>
      m === m.toUpperCase() ? 'DESIGN' : m[0] === m[0].toUpperCase() ? 'Design' : 'design'
    )
    .replace(/\bsoftwer\b/gi, (m) =>
      m === m.toUpperCase() ? 'SOFTWARE' : m[0] === m[0].toUpperCase() ? 'Software' : 'software'
    )
    .replace(/\btemplet(s?)\b/gi, (m, suffix) =>
      m === m.toUpperCase()
        ? `TEMPLATE${suffix.toUpperCase()}`
        : m[0] === m[0].toUpperCase()
        ? `Template${suffix}`
        : `template${suffix}`
    );
}

/**
 * Classifies a product into Design Resource, Software, or PC Game
 * based on its explicit productType and categoryName.
 */
export function getProductAssetKind(product: Pick<Product, 'productType' | 'categoryName'>): AssetKind {
  const typeLower = (product.productType || '').toLowerCase();
  const catLower = (product.categoryName || '').toLowerCase();

  if (typeLower === 'game' || catLower.includes('game')) {
    return 'game';
  }
  if (
    typeLower === 'software' ||
    typeLower === 'app' ||
    catLower.includes('software') ||
    catLower.includes('softwer')
  ) {
    return 'software';
  }
  if (
    catLower.includes('brush') ||
    catLower.includes('png') ||
    catLower.includes('template') ||
    catLower.includes('templet') ||
    ((typeLower === 'template' || typeLower === 'theme') &&
      !catLower.includes('design') &&
      !catLower.includes('desing'))
  ) {
    return 'templates';
  }
  return 'design';
}

const ASSET_KIND_META: Record<AssetKind, AssetKindMeta> = {
  design: {
    kind: 'design',
    label: 'Design Resource',
    shortLabel: 'Design Resource',
    badgeClass: 'bg-purple-950/85 text-purple-100 border-purple-400/40',
    chipClass: 'bg-purple-50 text-[#7a00ea] border-purple-200/80',
    slimPillClass: 'bg-purple-50/90 text-[#7a00ea]',
    accentText: 'text-[#7a00ea]',
  },
  templates: {
    kind: 'templates',
    label: 'Template',
    shortLabel: 'Templates',
    badgeClass: 'bg-amber-950/85 text-amber-100 border-amber-400/40',
    chipClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    slimPillClass: 'bg-amber-50/90 text-amber-700',
    accentText: 'text-amber-600',
  },
  software: {
    kind: 'software',
    label: 'Software & Tool',
    shortLabel: 'Software',
    badgeClass: 'bg-sky-950/85 text-sky-100 border-sky-400/40',
    chipClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
    slimPillClass: 'bg-sky-50/90 text-sky-700',
    accentText: 'text-sky-600',
  },
  game: {
    kind: 'game',
    label: 'PC Game',
    shortLabel: 'PC Game',
    badgeClass: 'bg-indigo-950/85 text-indigo-100 border-indigo-400/40',
    chipClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    slimPillClass: 'bg-indigo-50/90 text-indigo-700',
    accentText: 'text-indigo-600',
  },
};

export function getAssetKindMeta(product: Pick<Product, 'productType' | 'categoryName'>): AssetKindMeta {
  return ASSET_KIND_META[getProductAssetKind(product)];
}
