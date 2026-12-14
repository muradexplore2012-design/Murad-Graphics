import { ProductType, DeliveryMethod, ProductVersionOption } from '../types';

export interface ProductDraftData {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  productType: ProductType;
  isFree: boolean;
  price: number;
  comparePrice: number;
  showDiscountBadge: boolean;
  showFreeBadge: boolean;
  thumbnail: string;
  previews: string[];
  photos: string[];
  directPhotoUrl: string;
  deliveryMethod: DeliveryMethod;
  googleDriveUrl: string;
  hasMultipleVersions: boolean;
  versions: ProductVersionOption[];
  directDownloadUrl: string;
  directFileName: string;
  directFileSize: number;
  zipPassword: string;
  customButtonText: string;
  downloadInstructions: string;
  availableFormats: string[];
  selectedFormats: string[];
  fileSizeText: string;
  version: string;
  compatibility: string;
  isCompatibilityManual: boolean;
  bundleContents: string;
  licenseTerms: string;
  tagsInput: string;
  isFeatured: boolean;
  isPinned: boolean;
  pinnedAt: string;
  isActive: boolean;
}

export interface ProductDraft {
  draftId: string;
  updatedAt: string;
  data: ProductDraftData;
}

const PRODUCT_DRAFTS_STORAGE_KEY = 'pixzen_product_drafts_v1';

export function getProductDrafts(): ProductDraft[] {
  try {
    const raw = localStorage.getItem(PRODUCT_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ProductDraft[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch {
    return [];
  }
}

export function getProductDraftById(draftId: string): ProductDraft | undefined {
  return getProductDrafts().find(d => d.draftId === draftId);
}

export function saveProductDraft(draft: ProductDraft): void {
  try {
    const existing = getProductDrafts().filter(d => d.draftId !== draft.draftId);
    const next = [draft, ...existing];
    localStorage.setItem(PRODUCT_DRAFTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function deleteProductDraft(draftId: string): void {
  try {
    const next = getProductDrafts().filter(d => d.draftId !== draftId);
    localStorage.setItem(PRODUCT_DRAFTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function hasMeaningfulDraftContent(data: ProductDraftData): boolean {
  return Boolean(
    data.name.trim() ||
    data.shortDescription.trim() ||
    data.description.trim() ||
    data.categoryId ||
    data.googleDriveUrl.trim() ||
    data.directDownloadUrl.trim() ||
    data.thumbnail.trim() ||
    data.photos.length > 0 ||
    data.previews.length > 0 ||
    data.tagsInput.trim() ||
    data.bundleContents.trim() ||
    data.licenseTerms.trim() ||
    data.selectedFormats.length > 0 ||
    data.price > 0 ||
    data.versions.some(v => v.label.trim() || v.downloadUrl.trim())
  );
}
