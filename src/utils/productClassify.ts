import { Product } from '../types';

export type AssetKind = 'design' | 'templates' | 'png' | 'software' | 'game';

export interface AssetKindMeta {
  kind: AssetKind;
  label: string;
  shortLabel: string;
  badgeClass: string;
  chipClass: string;
  accentText: string;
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
    catLower.includes('template') ||
    catLower.includes('templet') ||
    ((typeLower === 'template' || typeLower === 'theme') &&
      !catLower.includes('design') &&
      !catLower.includes('desing') &&
      !catLower.includes('png'))
  ) {
    return 'templates';
  }
  if (catLower.includes('png')) {
    return 'png';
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
    accentText: 'text-[#7a00ea]',
  },
  templates: {
    kind: 'templates',
    label: 'Template & Brush',
    shortLabel: 'Templates',
    badgeClass: 'bg-amber-950/85 text-amber-100 border-amber-400/40',
    chipClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    accentText: 'text-amber-600',
  },
  png: {
    kind: 'png',
    label: 'PNG Pack',
    shortLabel: 'PNG Pack',
    badgeClass: 'bg-teal-950/85 text-teal-100 border-teal-400/40',
    chipClass: 'bg-teal-50 text-teal-700 border-teal-200/80',
    accentText: 'text-teal-600',
  },
  software: {
    kind: 'software',
    label: 'Software & Tool',
    shortLabel: 'Software',
    badgeClass: 'bg-sky-950/85 text-sky-100 border-sky-400/40',
    chipClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
    accentText: 'text-sky-600',
  },
  game: {
    kind: 'game',
    label: 'PC Game',
    shortLabel: 'PC Game',
    badgeClass: 'bg-indigo-950/85 text-indigo-100 border-indigo-400/40',
    chipClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    accentText: 'text-indigo-600',
  },
};

export function getAssetKindMeta(product: Pick<Product, 'productType' | 'categoryName'>): AssetKindMeta {
  return ASSET_KIND_META[getProductAssetKind(product)];
}
