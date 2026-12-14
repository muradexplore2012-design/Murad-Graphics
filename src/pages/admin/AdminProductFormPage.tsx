import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { 
  createProduct, 
  updateProduct, 
  getProductById, 
  getCategories, 
  uploadImageWithFallback,
  recordAuditLog 
} from '../../services/api';
import { Product, Category, ProductType, DeliveryMethod, ProductVersionOption } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { 
  ArrowLeft, 
  Upload, 
  Check, 
  AlertCircle, 
  ExternalLink,
  Plus,
  Trash2,
  Sparkles,
  KeyRound,
  ShieldCheck,
  Tag,
  ImagePlus,
  FileText,
  Layers,
  Wand2
} from 'lucide-react';
import {
  getCategorySpecProfile,
  deriveCompatibilityFromFormats,
  getProductDisplaySpecs
} from '../../utils/categorySpecs';
import {
  getProductDraftById,
  saveProductDraft,
  deleteProductDraft,
  hasMeaningfulDraftContent,
  ProductDraftData
} from '../../utils/productDrafts';

const DEFAULT_FORMATS = [
  'AI',
  'EPS',
  'PSD',
  'PDF',
  'ZIP',
  'RAR',
  'APK',
  'EXE',
  'ISO',
  'Setup',
  'Portable'
];

export const AdminProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const draftIdParam = searchParams.get('draft');
  const activeDraftIdRef = useRef<string>(
    draftIdParam || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const isSubmittedRef = useRef(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productType, setProductType] = useState<ProductType>('template');

  // Pricing
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState<number>(0);
  const [comparePrice, setComparePrice] = useState<number>(0);
  const [showDiscountBadge, setShowDiscountBadge] = useState<boolean>(false);
  const [showFreeBadge, setShowFreeBadge] = useState<boolean>(false);

  // Images & Previews (Supports 1, 2, 3 or more photos)
  const [thumbnail, setThumbnail] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [directPhotoUrl, setDirectPhotoUrl] = useState('');

  // Delivery
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('google_drive');
  const [googleDriveUrl, setGoogleDriveUrl] = useState('');
  const [hasMultipleVersions, setHasMultipleVersions] = useState(false);
  const [versions, setVersions] = useState<ProductVersionOption[]>([]);
  const [directDownloadUrl, setDirectDownloadUrl] = useState('');
  const [directFileName, setDirectFileName] = useState('');
  const [directFileSize, setDirectFileSize] = useState<number>(0);
  const [zipPassword, setZipPassword] = useState('');
  const [customButtonText, setCustomButtonText] = useState('');
  const [downloadInstructions, setDownloadInstructions] = useState('');

  // Metadata
  const [availableFormats, setAvailableFormats] = useState<string[]>(DEFAULT_FORMATS);
  const [selectedFormats, setSelectedFormats] = useState<string[]>([]);
  const [customFormatInput, setCustomFormatInput] = useState('');
  const [fileSizeText, setFileSizeText] = useState('');
  const [version, setVersion] = useState('');
  const [compatibility, setCompatibility] = useState('');
  const [isCompatibilityManual, setIsCompatibilityManual] = useState(false);
  const [bundleContents, setBundleContents] = useState('');
  const [licenseTerms, setLicenseTerms] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [pinnedAt, setPinnedAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const selectedCategoryObj = categories.find(c => c.id === categoryId) || null;
  const categoryProfile = getCategorySpecProfile(
    selectedCategoryObj?.name,
    selectedCategoryObj?.slug,
    selectedCategoryObj
  );
  const categoryFormatOptions = Array.from(
    new Set([...categoryProfile.formatOptions, ...selectedFormats])
  );

  useEffect(() => {
    getCategories(false).then(setCategories);

    if (!id && draftIdParam) {
      const existingDraft = getProductDraftById(draftIdParam);
      if (existingDraft) {
        const d = existingDraft.data;
        activeDraftIdRef.current = existingDraft.draftId;
        setName(d.name || '');
        setSlug(d.slug || '');
        setShortDescription(d.shortDescription || '');
        setDescription(d.description || '');
        setCategoryId(d.categoryId || '');
        setProductType(d.productType || 'template');
        setIsFree(Boolean(d.isFree));
        setPrice(Number(d.price || 0));
        setComparePrice(Number(d.comparePrice || 0));
        setShowDiscountBadge(Boolean(d.showDiscountBadge));
        setShowFreeBadge(Boolean(d.showFreeBadge));
        setThumbnail(d.thumbnail || '');
        setPreviews(d.previews || []);
        setPhotos(d.photos || []);
        setDirectPhotoUrl(d.directPhotoUrl || '');
        setDeliveryMethod(d.deliveryMethod || 'google_drive');
        setGoogleDriveUrl(d.googleDriveUrl || '');
        setHasMultipleVersions(Boolean(d.hasMultipleVersions));
        setVersions(d.versions || []);
        setDirectDownloadUrl(d.directDownloadUrl || '');
        setDirectFileName(d.directFileName || '');
        setDirectFileSize(Number(d.directFileSize || 0));
        setZipPassword(d.zipPassword || '');
        setCustomButtonText(d.customButtonText || '');
        setDownloadInstructions(d.downloadInstructions || '');
        setAvailableFormats(d.availableFormats?.length ? d.availableFormats : DEFAULT_FORMATS);
        setSelectedFormats(d.selectedFormats || []);
        setFileSizeText(d.fileSizeText || '');
        setVersion(d.version || '');
        setCompatibility(d.compatibility || '');
        setIsCompatibilityManual(Boolean(d.isCompatibilityManual));
        setBundleContents(d.bundleContents || '');
        setLicenseTerms(d.licenseTerms || '');
        setTagsInput(d.tagsInput || '');
        setIsFeatured(Boolean(d.isFeatured));
        setIsPinned(Boolean(d.isPinned));
        setPinnedAt(d.pinnedAt || '');
        setIsActive(d.isActive !== undefined ? Boolean(d.isActive) : true);
        setDraftSavedAt(existingDraft.updatedAt);
      }
    }

    if (id) {
      getProductById(id).then((prod) => {
        if (prod) {
          setName(prod.name);
          setSlug(prod.slug);
          setShortDescription(prod.shortDescription || '');
          setDescription(prod.description || '');
          setCategoryId(prod.categoryId);
          setProductType(prod.productType);
          setIsFree(prod.isFree);
          setPrice(prod.price || 0);
          setComparePrice(prod.comparePrice || 0);
          setShowDiscountBadge(prod.showDiscountBadge ?? false);
          setShowFreeBadge(prod.showFreeBadge ?? false);
          setThumbnail(prod.thumbnail || '');
          setPreviews(prod.previews || []);
          const allInitialPhotos = [prod.thumbnail, ...(prod.previews || [])].filter(Boolean) as string[];
          setPhotos(allInitialPhotos);
          setDeliveryMethod(prod.deliveryMethod === 'direct_upload' ? 'direct_upload' : 'google_drive');
          setGoogleDriveUrl(prod.googleDriveUrl || '');
          setHasMultipleVersions(Boolean(prod.productType === 'software' && prod.hasMultipleVersions && prod.versions?.length));
          setVersions(prod.versions && prod.versions.length > 0 ? prod.versions : []);
          setZipPassword(prod.zipPassword || '');
          setCustomButtonText(prod.customButtonText || '');
          setDownloadInstructions(prod.downloadInstructions || '');
          if (prod.formats && prod.formats.length > 0) {
            setSelectedFormats(prod.formats);
            setAvailableFormats(prev => {
              const merged = [...prev];
              prod.formats.forEach(f => {
                if (!merged.includes(f)) merged.push(f);
              });
              return merged;
            });
          }
          setFileSizeText(prod.fileSizeText || '');
          setVersion(prod.version || '');
          setCompatibility(prod.compatibility || '');
          setIsCompatibilityManual(Boolean(prod.compatibility && prod.compatibility.trim()));
          setBundleContents(prod.bundleContents || '');
          setLicenseTerms(prod.licenseTerms || '');
          setTagsInput((prod.tags || []).join(', '));
          setIsFeatured(prod.isFeatured);
          setIsPinned(Boolean(prod.isPinned));
          setPinnedAt(prod.pinnedAt || '');
          setIsActive(prod.isActive);

          if (prod.fileMetadata) {
            setDirectDownloadUrl(prod.fileMetadata.downloadUrl || '');
            setDirectFileName(prod.fileMetadata.name || '');
            setDirectFileSize(prod.fileMetadata.size || 0);
          }
        }
      });
    }
  }, [id]);

  // Auto-generate slug from name
  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setSlug(generatedSlug);
    }
  };

  const handlePhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      const fileList = Array.from(files);
      setUploadProgress(15);
      const uploadedUrls: string[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const path = `previews/${Date.now()}_${i}_${file.name}`;
        const url = await uploadImageWithFallback(file, path, (p) => {
          const stepProgress = Math.round(((i + p / 100) / fileList.length) * 100);
          setUploadProgress(stepProgress);
        });
        uploadedUrls.push(url);
      }

      setPhotos(prev => {
        const next = [...prev, ...uploadedUrls];
        setThumbnail(next[0] || '');
        setPreviews(next.slice(1));
        return next;
      });
    } catch (err: any) {
      alert("Image upload failed: " + err.message);
    } finally {
      setUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setPhotos(prev => {
      const next = prev.filter((_, idx) => idx !== indexToRemove);
      setThumbnail(next[0] || '');
      setPreviews(next.slice(1));
      return next;
    });
  };

  const handleSetPrimaryPhoto = (indexToPrimary: number) => {
    setPhotos(prev => {
      const selected = prev[indexToPrimary];
      const rest = prev.filter((_, idx) => idx !== indexToPrimary);
      const next = [selected, ...rest];
      setThumbnail(next[0] || '');
      setPreviews(next.slice(1));
      return next;
    });
  };

  const handleAddDirectPhotoUrl = () => {
    const trimmed = directPhotoUrl.trim();
    if (!trimmed) return;
    setPhotos(prev => {
      const next = [...prev, trimmed];
      setThumbnail(next[0] || '');
      setPreviews(next.slice(1));
      return next;
    });
    setDirectPhotoUrl('');
  };

  const handleCategoryChange = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    const nextCat = categories.find(c => c.id === nextCategoryId) || null;
    const nextProfile = getCategorySpecProfile(nextCat?.name, nextCat?.slug, nextCat);
    setProductType(nextProfile.defaultProductType);

    if (!isEditing) {
      setSelectedFormats([]);
      setCompatibility('');
      setIsCompatibilityManual(false);
    } else if (!isCompatibilityManual && selectedFormats.length > 0) {
      setCompatibility(deriveCompatibilityFromFormats(selectedFormats, nextProfile));
    }
  };

  const toggleFormat = (fmt: string) => {
    const nextFormats = selectedFormats.includes(fmt)
      ? selectedFormats.filter(f => f !== fmt)
      : [...selectedFormats, fmt];

    setSelectedFormats(nextFormats);
    if (!isCompatibilityManual) {
      setCompatibility(
        nextFormats.length > 0 ? deriveCompatibilityFromFormats(nextFormats, categoryProfile) : ''
      );
    }
  };

  const handleAddCustomFormat = () => {
    const trimmed = customFormatInput.trim();
    if (!trimmed) return;
    if (!availableFormats.includes(trimmed)) {
      setAvailableFormats(prev => [...prev, trimmed]);
    }
    const nextFormats = selectedFormats.includes(trimmed)
      ? selectedFormats
      : [...selectedFormats, trimmed];
    setSelectedFormats(nextFormats);
    if (!isCompatibilityManual) {
      setCompatibility(deriveCompatibilityFromFormats(nextFormats, categoryProfile));
    }
    setCustomFormatInput('');
  };

  const handleAutoDetectCompatibility = () => {
    const detected =
      selectedFormats.length > 0
        ? deriveCompatibilityFromFormats(selectedFormats, categoryProfile)
        : categoryProfile.defaultCompatibility;
    setCompatibility(detected);
    setIsCompatibilityManual(false);
  };

  const createVersionRow = (label = '', downloadUrl = ''): ProductVersionOption => ({
    id: `ver_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label,
    downloadUrl,
    fileSize: ''
  });

  const handleToggleMultiVersion = () => {
    const next = !hasMultipleVersions;
    setHasMultipleVersions(next);
    if (next && versions.length === 0) {
      setVersions([
        createVersionRow('2024', googleDriveUrl.trim()),
        createVersionRow('2025', ''),
        createVersionRow('2026', '')
      ]);
    }
  };

  const handleAddVersionPreset = (presetLabel: string) => {
    setVersions(prev => {
      if (prev.some(v => v.label.trim().toLowerCase() === presetLabel.toLowerCase())) {
        return prev;
      }
      return [...prev, createVersionRow(presetLabel)];
    });
  };

  const handleUpdateVersion = (index: number, field: keyof ProductVersionOption, value: string) => {
    setVersions(prev => prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  };

  const handleRemoveVersion = (index: number) => {
    setVersions(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (isEditing || isSubmittedRef.current) return;

    const draftData: ProductDraftData = {
      name,
      slug,
      shortDescription,
      description,
      categoryId,
      productType,
      isFree,
      price,
      comparePrice,
      showDiscountBadge,
      showFreeBadge,
      thumbnail,
      previews,
      photos,
      directPhotoUrl,
      deliveryMethod,
      googleDriveUrl,
      hasMultipleVersions,
      versions,
      directDownloadUrl,
      directFileName,
      directFileSize,
      zipPassword,
      customButtonText,
      downloadInstructions,
      availableFormats,
      selectedFormats,
      fileSizeText,
      version,
      compatibility,
      isCompatibilityManual,
      bundleContents,
      licenseTerms,
      tagsInput,
      isFeatured,
      isPinned,
      pinnedAt,
      isActive
    };

    const persistDraft = () => {
      if (isSubmittedRef.current) return;
      if (!hasMeaningfulDraftContent(draftData)) return;
      const now = new Date().toISOString();
      saveProductDraft({
        draftId: activeDraftIdRef.current,
        updatedAt: now,
        data: draftData
      });
      setDraftSavedAt(now);
    };

    const timer = window.setTimeout(persistDraft, 300);
    window.addEventListener('beforeunload', persistDraft);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeunload', persistDraft);
    };
  }, [
    isEditing,
    name,
    slug,
    shortDescription,
    description,
    categoryId,
    productType,
    isFree,
    price,
    comparePrice,
    showDiscountBadge,
    showFreeBadge,
    thumbnail,
    previews,
    photos,
    directPhotoUrl,
    deliveryMethod,
    googleDriveUrl,
    hasMultipleVersions,
    versions,
    directDownloadUrl,
    directFileName,
    directFileSize,
    zipPassword,
    customButtonText,
    downloadInstructions,
    availableFormats,
    selectedFormats,
    fileSizeText,
    version,
    compatibility,
    isCompatibilityManual,
    bundleContents,
    licenseTerms,
    tagsInput,
    isFeatured,
    isPinned,
    pinnedAt,
    isActive
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug || !categoryId) {
      alert("Please fill in the product name, slug, and category.");
      return;
    }

    if (!isFree && price <= 0) {
      alert("Paid products require a valid price in BDT.");
      return;
    }

    const isMultiVersionSoftware = productType === 'software' && hasMultipleVersions;
    const cleanedVersions = isMultiVersionSoftware
      ? versions
          .map(v => ({
            id: v.id || `ver_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            label: v.label.trim(),
            downloadUrl: v.downloadUrl.trim(),
            ...(v.fileSize?.trim() ? { fileSize: v.fileSize.trim() } : {})
          }))
          .filter(v => v.label || v.downloadUrl)
      : [];

    if (isMultiVersionSoftware) {
      if (cleanedVersions.length === 0) {
        alert("মাল্টিপল ভার্সন মোডে কমপক্ষে ১টি ভার্সন (যেমন: 2024) এবং তার Google Drive লিংক দিন।");
        return;
      }
      if (cleanedVersions.some(v => !v.label || !v.downloadUrl)) {
        alert("প্রতিটি ভার্সনের জন্য ভার্সন নাম (যেমন: 2024) এবং Google Drive লিংক দুটিই দিন।");
        return;
      }
    } else if (deliveryMethod === 'google_drive' && !googleDriveUrl.trim()) {
      alert("Please enter the Google Drive URL when Google Drive delivery is chosen.");
      return;
    }

    setLoading(true);
    try {
      const selectedCategoryObj = categories.find(c => c.id === categoryId);
      const tagsArray = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
      const primaryDriveUrl = isMultiVersionSoftware
        ? cleanedVersions[0].downloadUrl
        : googleDriveUrl.trim();

      const productPayload = {
        name,
        slug,
        shortDescription,
        description,
        categoryId,
        categoryName: selectedCategoryObj?.name || 'General',
        productType,
        isFree,
        price: isFree ? 0 : Number(price),
        comparePrice: isFree ? 0 : Number(comparePrice || 0),
        showDiscountBadge: Boolean(showDiscountBadge),
        showFreeBadge: Boolean(showFreeBadge),
        thumbnail: photos[0] || thumbnail || '',
        previews: photos.length > 1 ? photos.slice(1) : (photos.length === 1 ? [] : previews),
        deliveryMethod,
        googleDriveUrl: primaryDriveUrl,
        hasMultipleVersions: isMultiVersionSoftware,
        versions: cleanedVersions,
        zipPassword: zipPassword.trim() || '',
        customButtonText: customButtonText.trim() || '',
        downloadInstructions: downloadInstructions.trim() || '',
        ...(directDownloadUrl ? {
          fileMetadata: {
            name: directFileName || 'download_asset',
            size: directFileSize || 0,
            mimeType: 'application/octet-stream',
            format: selectedFormats[0] || 'ZIP',
            downloadUrl: directDownloadUrl,
            updatedAt: new Date().toISOString()
          }
        } : {}),
        formats: selectedFormats,
        fileSizeText: fileSizeText.trim(),
        version: version.trim(),
        compatibility: compatibility.trim(),
        bundleContents,
        licenseTerms,
        tags: tagsArray,
        isFeatured,
        isPinned,
        pinnedAt: isPinned ? (pinnedAt || new Date().toISOString()) : '',
        isActive
      };

      if (isEditing && id) {
        await updateProduct(id, productPayload);
        await recordAuditLog({
          adminUid: user?.uid || '',
          adminEmail: user?.email || '',
          action: 'UPDATE_PRODUCT',
          targetType: 'PRODUCT',
          targetId: id,
          details: { name }
        });
      } else {
        const newId = await createProduct(productPayload);
        isSubmittedRef.current = true;
        deleteProductDraft(activeDraftIdRef.current);
        await recordAuditLog({
          adminUid: user?.uid || '',
          adminEmail: user?.email || '',
          action: 'CREATE_PRODUCT',
          targetType: 'PRODUCT',
          targetId: newId,
          details: { name }
        });
      }

      navigate('/admin/products');
    } catch (err: any) {
      alert("Failed to save product: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back button */}
      <div className="flex items-center gap-4">
        <Link
          to="/admin/products"
          className="p-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl shadow-xs transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {isEditing ? `Edit Product: ${name}` : 'Create New Product'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Set pricing, upload previews, and configure digital delivery
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 text-xs text-slate-700">
        
        {/* Basic Details Box */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            1. Title, Slug & Category
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1 text-slate-800">Product Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Modern Ramadan Social Media Post Bundle"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1 text-slate-800">URL Slug *</label>
              <input
                type="text"
                required
                placeholder="modern-ramadan-post-bundle"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1 text-slate-800">Category *</label>
              <select
                required
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1 text-slate-800">Asset Type *</label>
              <select
                value={productType}
                onChange={(e) => {
                  const val = e.target.value as ProductType;
                  setProductType(val);
                  if (!customButtonText) {
                    if (val === 'game') setCustomButtonText(isFree ? 'Download Free Game' : 'Download Game');
                    else if (val === 'software') setCustomButtonText(isFree ? 'Download Free Software' : 'Download Software');
                    else if (val === 'graphic_resource') setCustomButtonText(isFree ? 'Download Free Resource' : 'Download Resource');
                    else if (val === 'template') setCustomButtonText(isFree ? 'Download Free Template' : 'Download Template');
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
              >
                <option value="game">🎮 Game / PC & Mobile Game</option>
                <option value="software">💻 Software / Tool / Application</option>
                <option value="graphic_resource">🎨 Graphic Resource</option>
                <option value="poster">🖼️ Poster</option>
                <option value="calendar">📅 Calendar</option>
                <option value="banner">🏳️ Banner</option>
                <option value="template">📄 Template</option>
                <option value="theme">🌐 Website Theme</option>
                <option value="font">🔤 Font</option>
                <option value="mockup">📱 Mockup</option>
                <option value="bundle">📦 Bundle</option>
                <option value="other">⚡ Other</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1 text-slate-800">Short Description</label>
              <input
                type="text"
                placeholder="Brief summary for product card..."
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1 text-slate-800">Full Detailed Description</label>
              <textarea
                rows={5}
                placeholder="Comprehensive overview of design assets, features, and instructions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>
          </div>
        </div>

        {/* Category-Wise Additional Information */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                <span>2. Additional Information (Category Wise)</span>
              </h2>
              <p className="text-slate-500 text-xs mt-0.5">
                {categoryProfile.helperHint}
              </p>
            </div>
            <span className="text-[11px] bg-purple-50 text-purple-700 border border-purple-200 font-bold px-3 py-1 rounded-full self-start sm:self-auto">
              {selectedCategoryObj ? selectedCategoryObj.name : 'Select Category Above'}
            </span>
          </div>

          {/* File Formats Selector (Category-Specific Options) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="font-bold text-slate-800 text-xs">
                File Formats ({selectedCategoryObj?.name || 'Category'} অনুযায়ী ফরম্যাট সিলেক্ট করুন)
              </label>
              {selectedFormats.length === 0 ? (
                <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md self-start sm:self-auto">
                  কোনো ফরম্যাট সিলেক্ট না করলে ক্যাটাগরির ডিফল্ট দেখাবে
                </span>
              ) : (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md self-start sm:self-auto">
                  Selected: {selectedFormats.join(', ')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {categoryFormatOptions.map((fmt) => {
                const isSelected = selectedFormats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => toggleFormat(fmt)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-sm ring-2 ring-purple-600/20'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300 hover:bg-purple-50/40'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    <span>{fmt}</span>
                  </button>
                );
              })}
            </div>

            {/* Add Custom Format */}
            <div className="flex items-center gap-2 pt-1 max-w-sm">
              <input
                type="text"
                placeholder="অন্য কোনো ফরম্যাট যোগ করুন (যেমন: SVG, MP4)"
                value={customFormatInput}
                onChange={(e) => setCustomFormatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomFormat();
                  }
                }}
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="button"
                onClick={handleAddCustomFormat}
                disabled={!customFormatInput.trim()}
                className="px-3 py-2 bg-slate-200 hover:bg-slate-300 disabled:opacity-40 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Compatibility (Auto-matched from Format or selectable presets) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-bold text-slate-800 text-xs">
                {categoryProfile.compatibilityLabel} (কোন সফটওয়্যার বা ডিভাইসে কাজ করবে)
              </label>
              <button
                type="button"
                onClick={handleAutoDetectCompatibility}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-blue-200 hover:bg-blue-100/60 text-blue-700 font-bold text-[11px] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Detect from Format</span>
              </button>
            </div>

            <input
              type="text"
              placeholder={categoryProfile.defaultCompatibility}
              value={compatibility}
              onChange={(e) => {
                setCompatibility(e.target.value);
                setIsCompatibilityManual(true);
              }}
              className="w-full bg-white border border-blue-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-xs"
            />

            {/* Category-Specific Compatibility Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-medium block">
                {selectedCategoryObj?.name || 'Category'} অনুযায়ী দ্রুত সিলেক্ট করুন:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {categoryProfile.compatibilityOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setCompatibility(opt);
                      setIsCompatibilityManual(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      compatibility === opt
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/60'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional File Size & Version */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-1 text-slate-800">
                File Size (ঐচ্ছিক / Optional)
              </label>
              <input
                type="text"
                placeholder={categoryProfile.fileSizePlaceholder}
                value={fileSizeText}
                onChange={(e) => setFileSizeText(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1 text-slate-800">
                {categoryProfile.versionLabel} (ঐচ্ছিক / Optional)
              </label>
              <input
                type="text"
                placeholder={categoryProfile.versionPlaceholder}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Live Preview of Additional Information Table */}
          {(() => {
            const previewProduct: Product = {
              id: 'preview',
              name: name || 'Preview Product',
              slug: slug || 'preview',
              shortDescription,
              description,
              categoryId,
              categoryName: selectedCategoryObj?.name || 'Category',
              productType,
              isFree,
              price,
              thumbnail: '',
              previews: [],
              deliveryMethod,
              formats: selectedFormats,
              compatibility,
              fileSizeText,
              version,
              tags: [],
              isFeatured,
        isPinned,
        pinnedAt: isPinned ? (pinnedAt || new Date().toISOString()) : '',
              isActive,
              downloadCount: 0,
              purchaseCount: 0,
              createdAt: '',
              updatedAt: ''
            };
            const previewSpecs = getProductDisplaySpecs(previewProduct, selectedCategoryObj);
            return (
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 py-2 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Live Preview — Additional Information Tab
                  </span>
                  <span className="text-[10px] text-slate-500">
                    প্রোডাক্ট পেজে এভাবে দেখাবে
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/60">
                      <td className="py-2.5 px-4 font-bold text-slate-700 w-1/3">Category</td>
                      <td className="py-2.5 px-4 text-slate-700">{selectedCategoryObj?.name || 'Not selected'}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-bold text-slate-700">File Formats</td>
                      <td className="py-2.5 px-4 text-slate-700 font-medium">{previewSpecs.formatsText}</td>
                    </tr>
                    <tr className="bg-slate-50/60">
                      <td className="py-2.5 px-4 font-bold text-slate-700">{previewSpecs.compatibilityLabel}</td>
                      <td className="py-2.5 px-4 text-slate-700 font-medium">{previewSpecs.compatibilityText}</td>
                    </tr>
                    {fileSizeText.trim() && (
                      <tr>
                        <td className="py-2.5 px-4 font-bold text-slate-700">File Size</td>
                        <td className="py-2.5 px-4 text-slate-700">{fileSizeText.trim()}</td>
                      </tr>
                    )}
                    {version.trim() && (
                      <tr className="bg-slate-50/60">
                        <td className="py-2.5 px-4 font-bold text-slate-700">{previewSpecs.versionLabel}</td>
                        <td className="py-2.5 px-4 text-slate-700">{version.trim()}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2.5 px-4 font-bold text-slate-700">Delivery Method</td>
                      <td className="py-2.5 px-4 text-slate-700">{previewSpecs.deliveryText}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>

        {/* Pricing Options */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            3. Pricing (Free or Paid)
          </h2>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setIsFree(false)}
              className={`flex-1 p-4 rounded-2xl border text-center font-bold text-xs transition-all ${
                !isFree
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              PAID PRODUCT (BDT ৳)
            </button>

            <button
              type="button"
              onClick={() => setIsFree(true)}
              className={`flex-1 p-4 rounded-2xl border text-center font-bold text-xs transition-all ${
                isFree
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              FREE GIVEAWAY (৳0)
            </button>
          </div>

          {!isFree && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="font-semibold block mb-1 text-slate-800">Selling Price (BDT ৳) *</label>
                <input
                  type="number"
                  min="0"
                  required={!isFree}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-bold"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-800">Compare-at Price (Optional strike-through)</label>
                <input
                  type="number"
                  min="0"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Show Offer / Discount Badge Toggle with Custom Green Stroke & Green Fill Checkbox */}
              <div className="sm:col-span-2 pt-2">
                <div 
                  onClick={() => setShowDiscountBadge(!showDiscountBadge)}
                  className={`flex items-start sm:items-center gap-3.5 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none ${
                    showDiscountBadge 
                      ? 'border-emerald-500 bg-emerald-50 shadow-sm ring-2 ring-emerald-500/20' 
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  {/* Custom Checkbox with Green Stroke and Green Fill */}
                  <div
                    className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                      showDiscountBadge
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    {showDiscountBadge && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-bold text-xs sm:text-sm ${showDiscountBadge ? 'text-emerald-950' : 'text-slate-800'}`}>
                        Show Offer / Discount Badge (% OFF) on Product Card
                      </span>
                      {showDiscountBadge ? (
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-emerald-600 text-white font-extrabold uppercase tracking-wider shadow-xs border border-emerald-700">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-slate-200 text-slate-600 font-bold uppercase tracking-wider border border-slate-300">
                          HIDDEN
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] font-normal mt-1 leading-relaxed ${showDiscountBadge ? 'text-emerald-800' : 'text-slate-500'}`}>
                      টিক চিহ্ন দিলে কার্ডের উপর "50% OFF" স্টিকার শো করবে। আনচেক রাখলে প্রোডাক্ট কার্ডে কোনো অফার ব্যাজ দেখাবে না।
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Show Free Badge Toggle for Free Products */}
          {isFree && (
            <div className="pt-2">
              <div 
                onClick={() => setShowFreeBadge(!showFreeBadge)}
                className={`flex items-start sm:items-center gap-3.5 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none ${
                  showFreeBadge 
                    ? 'border-emerald-500 bg-emerald-50 shadow-sm ring-2 ring-emerald-500/20' 
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                }`}
              >
                {/* Custom Checkbox with Green Stroke and Green Fill */}
                <div
                  className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                    showFreeBadge
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                      : 'border-slate-300 bg-white hover:border-slate-400'
                  }`}
                >
                  {showFreeBadge && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-bold text-xs sm:text-sm ${showFreeBadge ? 'text-emerald-950' : 'text-slate-800'}`}>
                      Show Green "FREE" Badge on Product Card
                    </span>
                    {showFreeBadge ? (
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-emerald-600 text-white font-extrabold uppercase tracking-wider shadow-xs border border-emerald-700">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-slate-200 text-slate-600 font-bold uppercase tracking-wider border border-slate-300">
                        HIDDEN
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] font-normal mt-1 leading-relaxed ${showFreeBadge ? 'text-emerald-800' : 'text-slate-500'}`}>
                    টিক চিহ্ন দিলে কার্ডের উপর সবুজ "FREE" স্টিকার শো করবে। আনচেক রাখলে কোনো ব্যাজ দেখাবে না (পোস্টার ছবিতে নিজস্ব ডিজাইন থাকলে আনচেক রাখুন)।
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Digital File Delivery Method */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                4. Digital Delivery Method & Download Settings
              </h2>
              <p className="text-slate-500 text-xs mt-0.5">
                Google Drive লিংক এবং কাস্টমার কী ধরনের আইটেম (Game, Software নাকি Graphic Resource) ডাউনলোড করবে তা নির্ধারণ করুন।
              </p>
            </div>
            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full self-start sm:self-auto">
              Google Drive Delivery
            </span>
          </div>

          {/* Quick Item Type Chooser: Game, Software, Graphic Resource, Template */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span>এটি কী ধরনের আইটেম? (Game, Software নাকি Graphic Asset) *</span>
              </label>
              <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md self-start sm:self-auto">
                সিলেক্ট করলে বাটনের লিখা স্বয়ংক্রিয়ভাবে সেট হবে
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setProductType('game');
                  setCustomButtonText(isFree ? 'Download Free Game' : 'Download Game');
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  productType === 'game'
                    ? 'border-purple-600 bg-purple-50/80 text-purple-950 font-bold shadow-xs ring-2 ring-purple-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="text-2xl">🎮</span>
                <div>
                  <div className="text-xs font-bold">Game</div>
                  <div className="text-[10px] text-slate-500">PC / Mobile গেম</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProductType('software');
                  setCustomButtonText(isFree ? 'Download Free Software' : 'Download Software');
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  productType === 'software'
                    ? 'border-blue-600 bg-blue-50/80 text-blue-950 font-bold shadow-xs ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="text-2xl">💻</span>
                <div>
                  <div className="text-xs font-bold">Software</div>
                  <div className="text-[10px] text-slate-500">টুলস বা সফটওয়্যার</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProductType('graphic_resource');
                  setCustomButtonText(isFree ? 'Download Free Resource' : 'Download Resource');
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  productType === 'graphic_resource'
                    ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-bold shadow-xs ring-2 ring-emerald-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="text-2xl">🎨</span>
                <div>
                  <div className="text-xs font-bold">Graphic Asset</div>
                  <div className="text-[10px] text-slate-500">গ্রাফিক্স বা ডিজাইন</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProductType('template');
                  setCustomButtonText(isFree ? 'Download Free Template' : 'Download Template');
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  productType === 'template'
                    ? 'border-amber-600 bg-amber-50/80 text-amber-950 font-bold shadow-xs ring-2 ring-amber-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="text-2xl">📄</span>
                <div>
                  <div className="text-xs font-bold">Template</div>
                  <div className="text-[10px] text-slate-500">টেমপ্লেট বা থিম</div>
                </div>
              </button>
            </div>
          </div>

          {/* Multi-Version Software Switch (ONLY for Software products, e.g. Adobe 2024–2026) */}
          {productType === 'software' && (
            <div
              onClick={handleToggleMultiVersion}
              className={`flex items-start sm:items-center gap-3.5 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none ${
                hasMultipleVersions
                  ? 'border-blue-500 bg-blue-50/90 shadow-sm ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all mt-0.5 sm:mt-0 ${
                  hasMultipleVersions
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {hasMultipleVersions && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-bold text-xs sm:text-sm ${hasMultipleVersions ? 'text-blue-950' : 'text-slate-800'}`}>
                    Multi-Version Mode (যেমন: Adobe 2024, 2025, 2026)
                  </span>
                  {hasMultipleVersions ? (
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-blue-600 text-white font-extrabold uppercase tracking-wider shadow-xs">
                      ACTIVE
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] bg-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                      SINGLE LINK
                    </span>
                  )}
                </div>
                <p className={`text-[11px] font-normal mt-1 leading-relaxed ${hasMultipleVersions ? 'text-blue-800' : 'text-slate-500'}`}>
                  একটি সফটওয়্যারের একাধিক ভার্সন (যেমন: 2024, 2025, 2026) আলাদা Google Drive লিংকসহ যোগ করতে চাইলে এটি অন করুন। কাস্টমার ট্যাব/ড্রপডাউন থেকে ভার্সন বেছে ডাউনলোড করবে।
                </p>
              </div>
            </div>
          )}

          {/* Google Drive Link Box (Single Link OR Multi-Version Software Links) */}
          {productType === 'software' && hasMultipleVersions ? (
            <div className="p-4 sm:p-5 rounded-2xl bg-cyan-50/70 border border-cyan-200/90 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-xs text-cyan-900">
                  <Layers className="w-4 h-4 text-cyan-600" />
                  <span>প্রতিটি ভার্সনের Google Drive লিংক দিন (2024 – 2026+) *</span>
                </div>
                <button
                  type="button"
                  onClick={() => setVersions(prev => [...prev, createVersionRow()])}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-bold shadow-xs transition-all active:scale-95 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন ভার্সন যোগ করুন</span>
                </button>
              </div>

              {/* Quick Version Preset Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-medium mr-1">দ্রুত যোগ করুন:</span>
                {['2022', '2023', '2024', '2025', '2026'].map((yr) => {
                  const exists = versions.some(v => v.label.trim().toLowerCase() === yr.toLowerCase());
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleAddVersionPreset(yr)}
                      disabled={exists}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                        exists
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50 cursor-pointer'
                      }`}
                    >
                      {exists ? `✓ ${yr}` : `+ ${yr}`}
                    </button>
                  );
                })}
              </div>

              {/* Version Rows */}
              <div className="space-y-3">
                {versions.map((ver, index) => (
                  <div
                    key={ver.id}
                    className="p-3.5 bg-white rounded-2xl border border-cyan-200/80 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-100">
                        Version #{index + 1}
                      </span>
                      {versions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVersion(index)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="এই ভার্সনটি মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>মুছুন</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-4">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          ভার্সন নাম * (যেমন: 2024)
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 2024 বা CC 2025"
                          value={ver.label}
                          onChange={(e) => handleUpdateVersion(index, 'label', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-bold text-xs"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          সাইজ (ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 2.4 GB"
                          value={ver.fileSize || ''}
                          onChange={(e) => handleUpdateVersion(index, 'fileSize', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs"
                        />
                      </div>

                      <div className="sm:col-span-5">
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">
                          Google Drive লিংক *
                        </label>
                        <input
                          type="url"
                          required
                          placeholder="https://drive.google.com/..."
                          value={ver.downloadUrl}
                          onChange={(e) => handleUpdateVersion(index, 'downloadUrl', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed">
                💡 কাস্টমার প্রোডাক্ট পেইজ ও Pixzen BD Library-তে ট্যাব থেকে নিজের পছন্দের ভার্সন (যেমন: 2024 / 2025 / 2026) সিলেক্ট করে সেই ভার্সনের ফাইলটি ডাউনলোড করতে পারবে। নিচের কমন ZIP পাসওয়ার্ডটি সব ভার্সনেই কাজ করবে।
              </p>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-2xl bg-cyan-50/70 border border-cyan-200/90 space-y-3">
              <div className="flex items-center gap-2 font-bold text-xs text-cyan-900">
                <ExternalLink className="w-4 h-4 text-cyan-600" />
                <span>Google Drive Shareable Link *</span>
              </div>
              <input
                type="url"
                required
                placeholder="https://drive.google.com/file/d/..."
                value={googleDriveUrl}
                onChange={(e) => setGoogleDriveUrl(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-xs"
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Google Drive-এ ফাইল (গেম, সফটওয়্যার, অথবা জিপ ফাইল) আপলোড করে "Anyone with the link can view" পারমিশন দিয়ে শেয়ার লিংকটি এখানে দিন। কাস্টমার অর্ডার কনফার্ম হলে এই সুরক্ষিত লিংক থেকে ফাইল ডাউনলোড করতে পারবেন।
              </p>
            </div>
          )}

          {/* Custom Download Button Label Box (Addressing user request & circled screenshot) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/50 border border-purple-200/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#7a00ea]" />
                <span>ডাউনলোড বাটন লিখা / Download Button Text (কাস্টমাইজেশন)</span>
              </label>
              <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-md self-start sm:self-auto">
                ওয়েবসাইটে বাটনের উপর সরাসরি দেখাবে
              </span>
            </div>

            <input
              type="text"
              placeholder={
                isFree
                  ? (productType === 'game' ? 'Download Free Game' : productType === 'software' ? 'Download Free Software' : 'Download Free Resource')
                  : (productType === 'game' ? 'Download Game' : productType === 'software' ? 'Download Software' : 'Download Source File')
              }
              value={customButtonText}
              onChange={(e) => setCustomButtonText(e.target.value)}
              className="w-full bg-white border border-purple-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7a00ea] font-semibold text-xs"
            />

            {/* Quick Click Preset Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-medium block">
                এক ক্লিকে বাটনের টেক্সট পছন্দ করুন:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Download Free Game',
                  'Download Game',
                  'Download Free Software',
                  'Download Software',
                  'Download Free Resource',
                  'Download Resource',
                  'Download Free Template',
                  'Download File'
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCustomButtonText(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      customButtonText === preset
                        ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300 hover:bg-purple-50/50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                {customButtonText && (
                  <button
                    type="button"
                    onClick={() => setCustomButtonText('')}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                  >
                    রিসেট (অটোমেটিক)
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              💡 ফাঁকা রাখলে প্রোডাক্টের টাইপ (Game / Software / Resource) অনুযায়ী স্বয়ংক্রিয়ভাবে সঠিক নাম বাটনে চলে আসবে। আপনি চাইলে ওপরের বাটন চাপ দিয়ে অথবা লিখে যেকোনো টেক্সট দিতে পারেন।
            </p>
          </div>

          {/* ZIP / Extraction Password (Optional for drive / file deliveries) */}
            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#7a00ea]" />
                  <span>ZIP / ফাইল আনজিপ করার পাসওয়ার্ড (ঐচ্ছিক / Optional)</span>
                </label>
                <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-md">
                  পাসওয়ার্ড না থাকলে ফাঁকা রাখুন
                </span>
              </div>
              <input
                type="text"
                placeholder="যেমন: 1234 বা MG2026 (না থাকলে খালি রাখুন)"
                value={zipPassword}
                onChange={(e) => setZipPassword(e.target.value)}
                className="w-full bg-white border border-purple-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7a00ea] font-mono text-xs tracking-wider"
              />
              <p className="text-[11px] text-slate-600 leading-relaxed">
                💡 <strong>কখন দিবেন?</strong> ফাইলটিতে যদি আনজিপ করার কোনো পাসওয়ার্ড থাকে (যেমন ৪ সংখ্যার পাসওয়ার্ড), তবে সেটি এখানে দিন। কাস্টমার অর্ডার সফল হওয়ার পর স্বয়ংক্রিয়ভাবে একটি সুন্দর নোটিশে পাসওয়ার্ড ও কপি বাটন দেখতে পাবে। পাসওয়ার্ড না থাকলে এটি ফাঁকা রাখুন।
              </p>
            </div>

          {/* How-To-Use / Installation Instructions (কিভাবে কি করতে হবে) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-amber-700" />
                <span>কিভাবে কি করতে হবে / ইন্সটলেশন গাইড (ঐচ্ছিক / Optional)</span>
              </label>
              <span className="text-[10px] font-semibold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md self-start sm:self-auto">
                ডাউনলোড পপআপে কাস্টমার দেখতে পাবে
              </span>
            </div>

            <textarea
              rows={3}
              placeholder="যেমন: ১. জিপ ফাইলটি ডাউনলোড করে আনজিপ করুন। ২. আনজিপ করতে পাসওয়ার্ড MG2026 দিন। ৩. Setup.exe রান করে ইন্সটল করুন..."
              value={downloadInstructions}
              onChange={(e) => setDownloadInstructions(e.target.value)}
              className="w-full bg-white border border-amber-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs leading-relaxed"
            />

            {/* Quick Presets for Instructions */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-medium block">
                দ্রুত গাইডলাইন সিলেক্ট করুন:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setDownloadInstructions("১. ফাইলটি ডাউনলোড করে আনজিপ (Extract) করুন।\n২. আনজিপ করতে উপরের পাসওয়ার্ডটি দিন।\n৩. ভেতর থেকে Setup.exe বা গেম ফাইলটি রান করে প্লে করুন।")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-amber-200 text-amber-900 hover:bg-amber-100/60 cursor-pointer"
                >
                  🎮 গেম ইন্সটল গাইড
                </button>
                <button
                  type="button"
                  onClick={() => setDownloadInstructions("১. ফাইলটি ডাউনলোড করে আনজিপ করুন।\n২. পাসওয়ার্ড দিয়ে এক্সট্রাক্ট করুন।\n৩. Setup / Installer ফাইলটি রান করে ইন্সটল সম্পন্ন করুন।")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-amber-200 text-amber-900 hover:bg-amber-100/60 cursor-pointer"
                >
                  💻 সফটওয়্যার গাইড
                </button>
                <button
                  type="button"
                  onClick={() => setDownloadInstructions("১. জিপ ফাইলটি ডাউনলোড করে আনজিপ করুন।\n২. পাসওয়ার্ড চাইলে উপরের পাসওয়ার্ড দিন।\n৩. Photoshop / Illustrator এ সোর্স ফাইল ওপেন করে এডিট করুন।")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-amber-200 text-amber-900 hover:bg-amber-100/60 cursor-pointer"
                >
                  🎨 গ্রাফিক্স / ডিজাইন গাইড
                </button>
                {downloadInstructions && (
                  <button
                    type="button"
                    onClick={() => setDownloadInstructions('')}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                  >
                    খালি করুন
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              💡 কাস্টমার যখন ডাউনলোড বাটনে ক্লিক করবে, তখন এই নিয়মাবলীটি পপআপে দেখতে পাবে। খালি রাখলে স্বয়ংক্রিয় সাধারণ গাইডলাইন প্রদর্শিত হবে।
            </p>
          </div>
        </div>

        {/* Media & Previews (1/3+ Photos) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                5. Preview Images & Photos
              </h2>
              <p className="text-slate-500 text-xs mt-0.5">
                প্রোডাক্ট ছবির সাইজ 1080×1080 (1:1 স্কয়ার রেশিও) ব্যবহার করুন। ১ম ছবিটি মেইন থাম্বনেইল হিসেবে সেট হবে।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200/60 rounded-xl">
                {photos.length} Photo{photos.length === 1 ? '' : 's'} Selected
              </span>
            </div>
          </div>

          {/* Hidden multi-file input */}
          <input
            id="product-photos-file-input"
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotosUpload}
            disabled={uploadProgress !== null}
            className="hidden"
          />

          {/* Controls: Add Photo Button + URL input */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="product-photos-file-input"
                className={`inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs transition-all ${
                  uploadProgress !== null ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <ImagePlus className="w-4 h-4" />
                <span>Add Photo{photos.length > 0 ? 's' : ''}</span>
              </label>

              <span className="text-xs text-slate-400">
                Supports selecting 1 or multiple files from your device (JPG, PNG, WEBP)
              </span>
            </div>

            {/* Upload Progress Indicator */}
            {uploadProgress !== null && (
              <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-200/80 space-y-1.5 max-w-md">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-800">
                  <span>Uploading photos...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-blue-200/80 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Direct URL entry */}
            <div className="flex items-center gap-2 max-w-xl">
              <input
                type="text"
                placeholder="Or paste direct image URL (e.g. https://...)"
                value={directPhotoUrl}
                onChange={(e) => setDirectPhotoUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDirectPhotoUrl();
                  }
                }}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddDirectPhotoUrl}
                disabled={!directPhotoUrl.trim()}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* Photo Cards Grid with Specific Remove Buttons */}
          <div className="pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {photos.map((photoUrl, idx) => (
                <div
                  key={`${photoUrl}-${idx}`}
                  className="relative group rounded-2xl overflow-hidden border-2 border-slate-200 hover:border-blue-400 bg-slate-100 aspect-square shadow-xs hover:shadow-md transition-all flex flex-col"
                >
                  <img
                    src={photoUrl}
                    alt={`Product photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {/* Top Badges: Primary Indicator & Dedicated Remove Button */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                    {idx === 0 ? (
                      <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-lg shadow-sm">
                        Primary
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium rounded-lg">
                        Photo {idx + 1}
                      </span>
                    )}

                    {/* Specific Remove Button: clicking this removes THIS exact photo */}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="w-7 h-7 rounded-xl bg-white/95 hover:bg-rose-600 text-slate-700 hover:text-white flex items-center justify-center shadow-md transition-all active:scale-90 cursor-pointer"
                      title={`Remove Photo #${idx + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Set as Main Thumbnail Button on Hover (for non-primary photos) */}
                  {idx !== 0 && (
                    <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryPhoto(idx)}
                        className="w-full py-1.5 bg-black/80 hover:bg-blue-600 backdrop-blur-xs text-white text-[10px] font-bold rounded-lg shadow-sm transition-colors text-center cursor-pointer"
                      >
                        Set as Main
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Add Photo Dropzone Card */}
              <label
                htmlFor="product-photos-file-input"
                className={`aspect-square rounded-2xl bg-slate-50 hover:bg-blue-50/60 border-2 border-dashed border-slate-300 hover:border-blue-500 flex flex-col items-center justify-center text-slate-400 hover:text-blue-600 cursor-pointer transition-all group ${
                  uploadProgress !== null ? 'opacity-50 pointer-events-none' : ''
                }`}
                title="Click to add photo"
              >
                <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-slate-200 group-hover:border-blue-300 flex items-center justify-center mb-1.5 transition-colors">
                  <ImagePlus className="w-5 h-5 text-slate-500 group-hover:text-blue-600 transition-colors" />
                </div>
                <span className="text-xs font-bold text-slate-700 group-hover:text-blue-600 transition-colors">
                  Add Photo
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {photos.length === 0 ? 'Click to select' : `${photos.length} uploaded`}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Search Tags & Visibility */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            6. Search Tags & Visibility
          </h2>

          <div className="space-y-4">
            <div>
              <label className="font-semibold block mb-1 text-slate-800 text-xs">Search Tags (comma separated)</label>
              <input
                type="text"
                placeholder="flyer, ramadan, editable, mockup, psd"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-xs"
              />
            </div>
          </div>

          {/* Flags */}
          <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-slate-800">Feature on Homepage</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-amber-700">Pin to Top (সবার উপরে রাখুন)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-emerald-700">Published / Active</span>
            </label>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Link
            to="/admin/products"
            className="px-6 py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold bg-white transition-all shadow-xs"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? "Saving to Database..." : isEditing ? "Save Product Changes" : "Publish Product"}
          </button>
        </div>

      </form>
    </div>
  );
};
