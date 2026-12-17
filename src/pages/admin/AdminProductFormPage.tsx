import React, { useEffect, useRef, useState } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';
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
  const [subCategory, setSubCategory] = useState('');
  const [selectedAssetFileName, setSelectedAssetFileName] = useState('');
  const [assetUploadProgress, setAssetUploadProgress] = useState<number | null>(null);
  const [dimensions, setDimensions] = useState('1920x1080 px');
  const [colorMode, setColorMode] = useState<'RGB' | 'CMYK' | 'Other'>('CMYK');
  const [aiLoading, setAiLoading] = useState(false);

  const runAiAutoFill = async (promptForKey = true) => {
    const imgSrc = thumbnail || '';
    let apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || localStorage.getItem('pixzen_gemini_api_key') || '';
    if (!apiKey && imgSrc && promptForKey) {
      const entered = window.prompt('Gemini Free API Key দিন (Google AI Studio থেকে পাওয়া):');
      if (entered && entered.trim()) {
        apiKey = entered.trim();
        localStorage.setItem('pixzen_gemini_api_key', apiKey);
      }
    }

    if (apiKey && imgSrc) {
      setAiLoading(true);
      try {
        let base64Data = '';
        let mimeType = 'image/jpeg';
        if (imgSrc.startsWith('data:')) {
          const [meta, b64] = imgSrc.split(',');
          mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';
          base64Data = b64;
        } else {
          const resp = await fetch(imgSrc);
          const blob = await resp.blob();
          mimeType = blob.type || 'image/jpeg';
          base64Data = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1] || '');
            reader.readAsDataURL(blob);
          });
        }

        const isRegenerate = Boolean(name.trim());
        const prompt = `Analyze this digital product image for Pixzen BD marketplace. Return ONLY valid JSON (no markdown) with keys:
"title": SEO-friendly Bangla + English title (e.g. "আকর্ষণীয় পোস্টার ডিজাইন | Attractive Poster Design"),
"slug": lowercase-hyphenated-english-slug,
"productType": one of ["poster","calendar","banner","graphic_resource","font","image","template","software"],
"subCategory": one of ["ব্যানার","বইয়ের মলাট","ক্যালেন্ডার","সার্টিফিকেট","আইডি কার্ড","দাওয়াত কার্ড","লিফলেট","লোগো ডিজাইন","মগ ডিজাইন","প্যাড","পোস্টার","টাইপোগ্রাফি","ভেক্টর ইলিমেন্টস","ভিজিটিং কার্ড",""],
"shortDescription": 1-2 sentences in Bangla describing the design,
"description": 3-4 sentences in Bangla with SEO keywords, editable format & print-ready details,
"tags": array of 6-10 relevant Bangla & English SEO search keywords,
"downloadInstructions": 3-4 numbered professional steps in Bangla explaining how to download, extract, and edit/use this product.${
          isRegenerate
            ? `\n\nIMPORTANT: The user already tried "${name.trim()}" and wants a DIFFERENT, fresh, and more creative variation. Use completely new wording and fresh SEO keywords.`
            : ''
        }`;

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 15000);

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inlineData: { mimeType, data: base64Data } },
                  ],
                },
              ],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.85,
              },
            }),
          }
        );
        window.clearTimeout(timeoutId);
        const json = await res.json();
        if (!res.ok || json?.error) {
          const errMsg = json?.error?.message || res.statusText || 'API Error';
          if (errMsg.toLowerCase().includes('api key')) {
            localStorage.removeItem('pixzen_gemini_api_key');
          }
          setAiLoading(false);
          alert('Gemini AI Error: ' + errMsg);
          return;
        }
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          setAiLoading(false);
          alert('Gemini AI Error: ছবিটি বিশ্লেষণ করা যায়নি। আবার চেষ্টা করুন।');
          return;
        }
        const parsed = JSON.parse(jsonMatch[0]);

        if (parsed.title) handleNameChange(parsed.title);
        if (parsed.slug) setSlug(parsed.slug);
        if (parsed.productType) setProductType(parsed.productType as ProductType);
        if (parsed.subCategory !== undefined) setSubCategory(parsed.subCategory);
        if (parsed.shortDescription) setShortDescription(parsed.shortDescription);
        if (parsed.description) setDescription(parsed.description);
        if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
          setTagsInput(parsed.tags.map((t: string) => String(t).trim()).filter(Boolean).join(', '));
        }
        const resolvedType = (parsed.productType as ProductType) || productType;
            if (!customButtonText) {
          if (resolvedType === 'game') setCustomButtonText(isFree ? 'Download Free Game' : 'Download Game');
          else if (resolvedType === 'software') setCustomButtonText(isFree ? 'Download Free Software' : 'Download Software');
          else setCustomButtonText(isFree ? 'Download Free Resource' : 'Download Resource');
        }
        if (parsed.downloadInstructions) {
          setDownloadInstructions(parsed.downloadInstructions);
        } else if (!downloadInstructions) {
          if (resolvedType === 'software') {
            setDownloadInstructions('১. ডাউনলোড বাটনে ক্লিক করে ফাইলটি ডাউনলোড করুন।\n২. ZIP/RAR ফাইলটি আনজিপ (Extract) করুন।\n৩. Setup ফাইল রান করে ইনস্টল করুন।');
          } else if (resolvedType === 'game') {
            setDownloadInstructions('১. Google Drive থেকে গেম ফাইলটি ডাউনলোড করুন।\n২. WinRAR বা 7-Zip দিয়ে এক্সট্র্যাক্ট করুন।\n৩. গেমের মূল ফাইল রান করে খেলুন।');
          } else {
            setDownloadInstructions('১. ডাউনলোড বাটনে ক্লিক করে ফাইলটি সংগ্রহ করুন।\n২. ZIP ফাইল হলে আনজিপ করুন।\n৩. Adobe Illustrator বা Photoshop দিয়ে ওপেন করে সহজেই এডিট ও প্রিন্ট করুন।');
          }
        }
        setAiLoading(false);
        return;
      } catch (err: any) {
        console.error('Gemini AI error:', err);
        setAiLoading(false);
        alert('Gemini AI Error: ' + (err?.message || 'বিশ্লেষণ করতে সমস্যা হয়েছে।'));
        return;
      }
    }

    const title = name.trim();
    if (!title) {
      if (promptForKey) alert('প্রথমে একটি ছবি আপলোড করুন অথবা Product Title লিখুন।');
      return;
    }
    const typeLabel =
      productType === 'poster'
        ? 'পোস্টার ডিজাইন'
        : productType === 'calendar'
        ? 'ক্যালেন্ডার ডিজাইন'
        : productType === 'banner'
        ? 'ব্যানার ডিজাইন'
        : productType === 'software'
        ? 'সফটওয়্যার ও টুলস'
        : 'গ্রাফিক্স ডিজাইন রিসোর্স';

    setShortDescription(
      `${title} — একটি আকর্ষণীয় ও প্রফেশনাল মানের ${typeLabel}। সম্পূর্ণ এডিটেবল এবং প্রিন্ট-রেডি ফরম্যাটে তৈরি।`
    );
    setDescription(
      `${title} একটি আকর্ষণীয় ও প্রফেশনাল মানের ${typeLabel}, যা বিভিন্ন সামাজিক, সাংস্কৃতিক ও ব্যবসায়িক কাজের জন্য উপযুক্ত।\nএটি সম্পূর্ণ এডিটেবল ফরম্যাটে রয়েছে, যা সহজেই কাস্টমাইজ করা যায়। প্রিন্ট ও ডিজিটাল ব্যবহারের জন্য এটি সম্পূর্ণ প্রস্তুত।`
    );
        if (!customButtonText) {
      if (productType === 'game') setCustomButtonText(isFree ? 'Download Free Game' : 'Download Game');
      else if (productType === 'software') setCustomButtonText(isFree ? 'Download Free Software' : 'Download Software');
      else setCustomButtonText(isFree ? 'Download Free Resource' : 'Download Resource');
    }
    if (!downloadInstructions) {
      setDownloadInstructions(
        '১. ডাউনলোড বাটনে ক্লিক করে ফাইলটি সংগ্রহ করুন।\n২. ZIP ফাইল হলে আনজিপ করুন।\n৩. Adobe Illustrator বা Photoshop দিয়ে ওপেন করে সহজেই এডিট ও প্রিন্ট করুন।'
      );
    }
  };

  // AI auto-fill helper ready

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
  const [tagDraft, setTagDraft] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isLatestArrival, setIsLatestArrival] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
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
        setSubCategory((d as any).subCategory || '');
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
        setIsLatestArrival(Boolean((d as any).isLatestArrival));
        setIsTrending(Boolean((d as any).isTrending));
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
          setSubCategory(prod.subCategory || '');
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
          setIsLatestArrival(Boolean(prod.isLatestArrival));
          setIsTrending(Boolean(prod.isTrending));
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
    } else if (deliveryMethod === 'google_drive' && !googleDriveUrl.trim() && !selectedAssetFileName && !directDownloadUrl.trim()) {
      alert("ফাইল সিলেক্ট করুন অথবা Google Drive লিংক দিন।");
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
        isLatestArrival,
        isTrending,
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
        {/* Top Asset File & Google Drive Link Box */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-full bg-purple-50 border border-purple-200 text-[#7a00ea] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              ১
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <span>অ্যাসেট ফাইল (Zip / Source File) ও Google Drive লিংক</span>
                <span className="text-red-500">*</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ক্রেতারা ক্রয়ের পর এই ফাইলটি ডাউনলোড করবেন। (ZIP, RAR, 7Z, PSD, AI, EPS ইত্যাদি)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#7a00ea]/60 bg-slate-50/70 hover:bg-purple-50/30 transition-all cursor-pointer text-center">
              <Upload className="w-7 h-7 text-slate-400 mb-2" />
              <span className="text-xs font-bold text-slate-800">
                {assetUploadProgress !== null
                  ? `আপলোড হচ্ছে... ${assetUploadProgress}%`
                  : selectedAssetFileName
                  ? `✓ আপলোড সম্পন্ন: ${selectedAssetFileName}`
                  : 'ক্লিক করে ফাইল নির্বাচন করুন অথবা ড্র্যাগ করুন'}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">সর্বোচ্চ ৫০০ এমবি পর্যন্ত ফাইল সাপোর্টেড (Firebase Storage)</span>
              <div className="flex flex-wrap justify-center gap-1 mt-2.5">
                {['.zip', '.rar', '.7z', '.psd', '.ai', '.eps', '.pdf', '.svg'].map((ext) => (
                  <span key={ext} className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-500">
                    {ext}
                  </span>
                ))}
              </div>
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setSelectedAssetFileName(file.name);
                  setAssetUploadProgress(0);
                  const storageRef = ref(storage, `products/files/${Date.now()}_${file.name}`);
                  const uploadTask = uploadBytesResumable(storageRef, file);
                  uploadTask.on(
                    'state_changed',
                    (snap) => {
                      const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
                      setAssetUploadProgress(pct);
                    },
                    (err) => {
                      setAssetUploadProgress(null);
                      alert('Firebase Upload Error: ' + err.message);
                    },
                    async () => {
                      const url = await getDownloadURL(uploadTask.snapshot.ref);
                      setDirectDownloadUrl(url);
                      setDeliveryMethod('direct_upload');
                      setAssetUploadProgress(null);
                    }
                  );
                }}
              />
            </label>

            <div className="flex flex-col justify-center p-5 rounded-2xl bg-purple-50/40 border border-purple-200/80 space-y-2.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ExternalLink className="w-4 h-4 text-[#7a00ea]" />
                <span>Google Drive Shareable Link *</span>
              </label>
              <input
                type="text"
                placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                value={googleDriveUrl}
                onChange={(e) => setGoogleDriveUrl(e.target.value)}
                className="w-full bg-white border border-purple-200 rounded-xl p-3 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#7a00ea]"
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Google Drive-এ ফাইল আপলোড করে &quot;Anyone with the link can view&quot; পারমিশন দিয়ে শেয়ার লিংকটি এখানে দিন।
              </p>
            </div>
          </div>
        </div>
        
        {/* 2. প্রোডাক্ট ছবি ও গ্যালারি (৪:৩ অনুপাত) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-full bg-purple-50 border border-purple-200 text-[#7a00ea] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              ২
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <span>প্রোডাক্ট ছবি ও গ্যালারি (৪:৩ অনুপাত)</span>
                <span className="text-red-500">*</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ছবির রেশিও অবশ্যই ৪:৩ (১২০০×৯০০ পিক্সেল) হতে হবে। ১০০ কেবির বেশি হলে ক্লায়েন্ট সাইডে অটো কমপ্রেস হবে।
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-bold text-slate-800 text-xs block">
              মেইন থাম্বনেইল ছবি <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => document.getElementById('product-photos-file-input')?.click()}
              className="w-full flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#7a00ea]/60 bg-slate-50/70 hover:bg-purple-50/30 transition-all cursor-pointer text-center"
            >
              {thumbnail ? (
                <img src={thumbnail} alt="Thumbnail" className="w-28 h-28 object-cover rounded-xl border border-slate-200 mb-2 shadow-xs" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-2 text-slate-400">
                  <Upload className="w-5 h-5" />
                </div>
              )}
              <span className="text-xs font-bold text-slate-800">
                {thumbnail ? 'থাম্বনেইল ছবি পরিবর্তন করুন (৪:৩ অনুপাত)' : 'থাম্বনেইল ছবি নির্বাচন করুন (৪:৩ অনুপাত)'}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                যেমন: ১২০০×৯০০ বা ৮০০×৬০০ পিক্সেল (JPG, PNG, WEBP)
              </span>
            </button>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!thumbnail || aiLoading}
              onClick={() => runAiAutoFill(true)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                thumbnail
                  ? 'bg-[#7a00ea] hover:bg-purple-700 text-white border-[#7a00ea] shadow-xs'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{aiLoading ? 'জেমিনি বিশ্লেষণ করছে...' : 'জেমিনি অটো ফিল (Auto Fill)'}</span>
            </button>
            <p className="text-[11px] text-slate-500">
              ⓘ ছবি আপলোড সফল হলে বাটনটি সক্রিয় হবে।
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label className="font-bold text-slate-800 text-xs block">অতিরিক্ত গ্যালারি ছবিসমূহ (ঐচ্ছিক)</label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => document.getElementById('product-photos-file-input')?.click()}
                className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#7a00ea]/60 bg-slate-50/70 hover:bg-purple-50/30 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-[#7a00ea] transition-all cursor-pointer"
              >
                <span className="text-xl font-bold">+</span>
                <span className="text-[11px] font-semibold">গ্যালারি ছবি যুক্ত করুন</span>
              </button>
              {photos.slice(1).map((pUrl, idx) => (
                <div key={idx} className="w-32 h-32 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img src={pUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Basic Details Box + Right Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-start gap-3">
              <span className="w-7 h-7 rounded-full bg-purple-50 border border-purple-200 text-[#7a00ea] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                ৩
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <span>প্রোডাক্টের বিবরণ ও বিস্তারিত তথ্য</span>
                  <span className="text-red-500">*</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  শিরোনাম, ক্যাটাগরি, অ্যাসেট টাইপ ও আকর্ষণীয় বিবরণ দিন।
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={() => runAiAutoFill(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7a00ea] hover:bg-purple-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'এআই বিশ্লেষণ করছে...' : 'এআই অটো ফিল'}</span>
            </button>
          </div>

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
              <label className="font-semibold block mb-1 text-slate-800">সাব-ক্যাটাগরি (ঐচ্ছিক)</label>
              <select
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
              >
                <option value="">সাব-ক্যাটাগরি নির্বাচন করুন</option>
                <option value="ব্যানার">ব্যানার</option>
                <option value="বইয়ের মলাট">বইয়ের মলাট</option>
                <option value="ক্যালেন্ডার">ক্যালেন্ডার</option>
                <option value="সার্টিফিকেট">সার্টিফিকেট</option>
                <option value="আইডি কার্ড">আইডি কার্ড</option>
                <option value="দাওয়াত কার্ড">দাওয়াত কার্ড</option>
                <option value="লিফলেট">লিফলেট</option>
                <option value="লোগো ডিজাইন">লোগো ডিজাইন</option>
                <option value="মগ ডিজাইন">মগ ডিজাইন</option>
                <option value="প্যাড">প্যাড</option>
                <option value="পোস্টার">পোস্টার</option>
                <option value="টাইপোগ্রাফি">টাইপোগ্রাফি</option>
                <option value="ভেক্টর ইলিমেন্টস">ভেক্টর ইলিমেন্টস</option>
                <option value="ভিজিটিং কার্ড">ভিজিটিং কার্ড</option>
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
                <option value="graphic_resource">🎨 গ্রাফিক্স ডিজাইন (Graphic Resource)</option>
                <option value="font">🔤 ফন্ট (Font)</option>
                <option value="image">📸 ছবি (Photo)</option>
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
              <label className="font-semibold block mb-1.5 text-slate-800">
                এক্সেস টাইপ (Access Type) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsFree(false)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    !isFree
                      ? 'border-[#7a00ea] bg-purple-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">পেইড (Paid)</span>
                    {!isFree && <Check className="w-4 h-4 text-[#7a00ea]" />}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    ক্রেতারা পেমেন্ট করে ডাউনলোড করতে পারবে।
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFree(true)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    isFree
                      ? 'border-[#7a00ea] bg-purple-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">ফ্রি এসেট (Free)</span>
                    {isFree && <Check className="w-4 h-4 text-[#7a00ea]" />}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    সকলের জন্য উন্মুক্ত। ব্র্যান্ডিং ও ফলোয়ার বাড়াতে দারুণ কার্যকর।
                  </p>
                </button>
              </div>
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

            <div className="sm:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-800">সার্চ ট্যাগসমূহ (কমা বা এন্টার চাপুন)</label>
                <span className="text-[11px] font-semibold text-slate-400">
                  {tagsInput.split(',').map((t) => t.trim()).filter(Boolean).length} ট্যাগ
                </span>
              </div>
              <input
                type="text"
                placeholder="banner, eid, social media, template..."
                value={tagDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes(',')) {
                    const parts = val.split(',').map((p) => p.trim()).filter(Boolean);
                    if (parts.length > 0) {
                      const existing = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
                      const merged = Array.from(new Set([...existing, ...parts]));
                      setTagsInput(merged.join(', '));
                    }
                    setTagDraft('');
                  } else {
                    setTagDraft(val);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const trimmed = tagDraft.trim();
                    if (trimmed) {
                      const existing = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
                      const merged = Array.from(new Set([...existing, trimmed]));
                      setTagsInput(merged.join(', '));
                      setTagDraft('');
                    }
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7a00ea] focus:bg-white transition-all"
              />
              {tagsInput.split(',').map((t) => t.trim()).filter(Boolean).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tagsInput
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 text-[#7a00ea] border border-purple-200/80 text-[11px] font-bold"
                      >
                        <span>🏷️ {tag}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = tagsInput
                              .split(',')
                              .map((t) => t.trim())
                              .filter((t) => t && t !== tag);
                            setTagsInput(next.join(', '));
                          }}
                          className="text-purple-400 hover:text-rose-600 font-extrabold cursor-pointer"
                          aria-label={`Remove ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Compact Live Card Preview */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Live Card Preview</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#7a00ea] border border-purple-200/70">
              Storefront
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt={name || 'Preview'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  No Preview Image
                </div>
              )}
              <span
                className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold text-white shadow-xs ${
                  isFree ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              >
                {isFree ? 'FREE' : `৳${price || 0}`}
              </span>
            </div>

            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-[#7a00ea] text-[10px] font-bold truncate">
                  {subCategory || categories.find((c) => c.id === categoryId)?.name || 'Design Resources'}
                </span>
              </div>

              <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug min-h-[2rem]">
                {name || 'Product Title Preview...'}
              </h3>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <span className="text-sm font-extrabold text-[#7a00ea]">
                  {isFree ? 'Free' : `৳${price || 0}`}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                  ⚡ Instant Access
                </span>
              </div>

              <div className="w-full py-2 rounded-xl bg-[#7a00ea] text-white text-xs font-bold text-center">
                {isFree ? 'Get Free' : 'Buy Now'}
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* 2. টেকনিক্যাল বৈশিষ্ট্য (Technical Attributes) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-full bg-purple-50 border border-purple-200 text-[#7a00ea] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
              ২
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                টেকনিক্যাল বৈশিষ্ট্য (Technical Attributes)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ফাইলের ধরন, সফটওয়্যার সংস্করণ, সাইজ ও কালার মোড নির্বাচন করুন।
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-1.5 text-slate-800 text-xs">ফাইল ফরম্যাট</label>
              <select
                value={selectedFormats[0] || 'EPS'}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedFormats(val ? [val] : []);
                  if (!compatibility) {
                    if (val === 'PSD') setCompatibility('Adobe Photoshop');
                    else if (val === 'AI' || val === 'EPS') setCompatibility('Adobe Illustrator');
                    else if (val === 'CDR') setCompatibility('CorelDRAW');
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#7a00ea] focus:bg-white transition-all"
              >
                <option value="EPS">EPS</option>
                <option value="PSD">PSD</option>
                <option value="AI">AI</option>
                <option value="CDR">CDR</option>
                <option value="PDF">PDF</option>
                <option value="SVG">SVG</option>
                <option value="PNG">PNG</option>
                <option value="ZIP">ZIP</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1.5 text-slate-800 text-xs">ব্যবহৃত সফটওয়্যার</label>
              <select
                value={compatibility || 'Adobe Illustrator'}
                onChange={(e) => setCompatibility(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#7a00ea] focus:bg-white transition-all"
              >
                <option value="Adobe Illustrator">Adobe Illustrator</option>
                <option value="Adobe Photoshop">Adobe Photoshop</option>
                <option value="Adobe Illustrator & Photoshop">Adobe Illustrator & Photoshop</option>
                <option value="CorelDRAW">CorelDRAW</option>
                <option value="Canva / Figma / Web">Canva / Figma / Web</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1.5 text-slate-800 text-xs">ডাইমেনশন (Dimensions)</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="1920x1080 px"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#7a00ea] focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1.5 text-slate-800 text-xs">কালার মোড</label>
              <div className="grid grid-cols-3 gap-2">
                {(['RGB', 'CMYK', 'Other'] as const).map((mode) => {
                  const active = colorMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setColorMode(mode)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#7a00ea]/40'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
              <p className="text-slate-500 text-xs mt-0.5">
                {categoryProfile.helperHint}
              </p>
        {/* Pricing Options */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            3. Pricing (Free or Paid)
          </h2>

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
                ZIP পাসওয়ার্ড ও ইন্সটলেশন গাইড সেট করুন।
              </p>
            </div>
          </div>

          {/* Quick Item Type Chooser removed */}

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
          ) : null}

          {/* Custom Download Button Label Box (Only for Free Products) */}
          {isFree && (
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
          )}

          {/* Side-by-side: ZIP Password & Installation Guide */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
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
          </div>
          </div>
        </div>
        {/* Media & Previews (1/3+ Photos) */}
        <input id="product-photos-file-input" type="file" accept="image/*" multiple onChange={handlePhotosUpload} className="hidden" />
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">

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
                checked={isLatestArrival}
                onChange={(e) => setIsLatestArrival(e.target.checked)}
                className="rounded text-[#7a00ea] focus:ring-[#7a00ea] w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-[#7a00ea]">Latest Arrivals (হোমপেজ)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
              />
              <span className="font-bold text-rose-600">Trending Now (হোমপেজ)</span>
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
