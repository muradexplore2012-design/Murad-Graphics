import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Download, 
  FileText, 
  ShoppingCart, 
  Heart, 
  CheckCircle2, 
  Mail,
  MessageSquare,
  X,
  Star,
  ShieldCheck,
  Check,
  Sparkles,
  Layers,
  HardDrive,
  ExternalLink,
  KeyRound,
  Copy,
  ArrowRight
} from 'lucide-react';
import { 
  getProductBySlug, 
  getProducts, 
  getCategories,
  grantFreeEntitlement, 
  checkUserEntitlement, 
  recordDownloadEvent,
  getProductReviews,
  createReview 
} from '../../services/api';
import { Category, Product, Review } from '../../types';
import { getProductDisplaySpecs } from '../../utils/categorySpecs';
import { getAssetKindMeta, formatCategoryDisplayName } from '../../utils/productClassify';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { ProductCard } from '../../components/ui/ProductCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoginRequiredModal } from '../../components/ui/LoginRequiredModal';
import confetti from 'canvas-confetti';
import { useSEO } from '../../hooks/useSEO';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, isInCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [productCategory, setProductCategory] = useState<Category | null>(null);

  useSEO({
    title: product ? `${product.name} - Free Download & Resources` : 'Product Details',
    description: product ? (product.shortDescription || product.description?.replace(/<[^>]+>/g, '').slice(0, 160)) : undefined,
    keywords: product ? `${product.tags?.join(', ') || ''}, ${product.name}, Free Download, Pixzen BD, ${product.formats?.join(', ') || ''}` : undefined,
    canonical: product ? `/product/${product.slug || product.id}` : undefined,
    ogImage: product?.thumbnail || (product?.previews && product.previews[0]),
    ogType: 'product',
    schema: product ? {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.shortDescription || product.description?.replace(/<[^>]+>/g, '').slice(0, 200),
      image: [product.thumbnail, ...(product.previews || [])].filter(Boolean),
      brand: {
        '@type': 'Brand',
        name: 'Pixzen BD'
      },
      offers: {
        '@type': 'Offer',
        url: `https://pixzenbd.netlify.app/product/${product.slug || product.id}`,
        priceCurrency: 'BDT',
        price: product.isFree ? '0' : (product.price || 0).toString(),
        availability: 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: 'Pixzen BD'
        }
      }
    } : undefined
  });
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [hasEntitlement, setHasEntitlement] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState('');
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [copiedZipPass, setCopiedZipPass] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');

  // Interactive Product States (Matching user screenshot)
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'description' | 'additional' | 'reviews'>('description');
  const [isZoomOpen, setIsZoomOpen] = useState<boolean>(false);
  const [isHoverZoom, setIsHoverZoom] = useState<boolean>(false);
  const [isNonStandardRatio, setIsNonStandardRatio] = useState<boolean>(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [modalZoomed, setModalZoomed] = useState<boolean>(false);

  // Review form state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);


  // Freeze background scrolling when modal is open
  useEffect(() => {
    if (showDownloadModal || isZoomOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [showDownloadModal, isZoomOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    let isMounted = true;
    const loadProduct = async () => {
      if (!slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const prod = await getProductBySlug(slug);
        if (!isMounted) return;
        setProduct(prod);

        if (prod) {
          setSelectedImage(prod.thumbnail || (prod.previews && prod.previews[0]) || '/logo.png');
          const pendingVer = sessionStorage.getItem('mg_pending_free_version') || '';
          if (
            pendingVer &&
            prod.productType === 'software' &&
            prod.hasMultipleVersions &&
            prod.versions?.some((v) => v.id === pendingVer)
          ) {
            setSelectedVersionId(pendingVer);
          } else {
            setSelectedVersionId('');
          }

          // Check entitlement if user is logged in (non-blocking)
          if (user) {
            checkUserEntitlement(user.uid, prod.id).then((entitled) => {
              if (isMounted) setHasEntitlement(entitled);
            }).catch(() => {});
          }

          // Fetch matching category for category-specific Additional Information (non-blocking)
          getCategories(false).then((cats) => {
            if (isMounted) {
              const matchedCat =
                cats.find((c) => c.id === prod.categoryId) ||
                cats.find((c) => c.name.toLowerCase() === (prod.categoryName || '').toLowerCase()) ||
                null;
              setProductCategory(matchedCat);
            }
          }).catch(() => {});

          // Fetch related products in same category (non-blocking)
          getProducts({ categoryId: prod.categoryId, limitCount: 4 }).then((related) => {
            if (isMounted) setRelatedProducts(related.filter(r => r.id !== prod.id));
          }).catch(() => {});

          // Fetch reviews (non-blocking)
          getProductReviews(prod.id).then((revs) => {
            if (isMounted) setReviews(revs);
          }).catch(() => {});
        }
      } catch (err) {
        console.error("Error loading product detail:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [slug, user]);

  useEffect(() => {
    if (user && product) {
      const pending = sessionStorage.getItem('mg_pending_free_download');
      const pendingVer = sessionStorage.getItem('mg_pending_free_version') || '';
      if (pending === product.id) {
        sessionStorage.removeItem('mg_pending_free_download');
        sessionStorage.removeItem('mg_pending_free_version');
        const hasMultiVer =
          product.productType === 'software' &&
          product.hasMultipleVersions &&
          Array.isArray(product.versions) &&
          product.versions.some((v) => v.label && v.downloadUrl);
        if (!hasMultiVer || pendingVer) {
          handleFreeDownload(pendingVer);
        }
      }
    }
  }, [user, product?.id]);

  const handleFreeDownload = async (overrideVersionId?: string) => {
    if (!product) return;
    const versionsList =
      product.productType === 'software' &&
      product.hasMultipleVersions &&
      Array.isArray(product.versions)
        ? product.versions.filter((v) => v.label && v.downloadUrl)
        : [];
    const chosenVersionId = overrideVersionId ?? selectedVersionId;
    if (versionsList.length > 0 && !versionsList.some((v) => v.id === chosenVersionId)) {
      return;
    }
    if (!user) {
      sessionStorage.setItem('mg_pending_free_download', product.id);
      if (chosenVersionId) {
        sessionStorage.setItem('mg_pending_free_version', chosenVersionId);
      }
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    setDownloading(true);
    try {
      await grantFreeEntitlement({ 
        uid: user.uid, 
        email: user.email || '', 
        displayName: user.displayName || undefined 
      }, product);
      setHasEntitlement(true);
      // Remove from deleted blacklist if previously deleted
      try {
        const delKey = `mg_deleted_product_ids_${user.uid}`;
        const rawDel = localStorage.getItem(delKey);
        if (rawDel) {
          const list = JSON.parse(rawDel);
          if (Array.isArray(list)) {
            localStorage.setItem(delKey, JSON.stringify(list.filter(id => id !== product.id)));
          }
        }
      } catch {}

      // Immediately cache in localStorage and sessionStorage so Pixzen BD Library displays it instantly without any delay
      try {
        const cacheKey = `mg_user_entitlements_${user.uid}`;
        const raw = localStorage.getItem(cacheKey) || sessionStorage.getItem(`mg_cache_entitlements_${user.uid}`);
        const existing = raw ? JSON.parse(raw) : [];
        if (!existing.some((e: any) => e.productId === product.id)) {
          existing.unshift({
            id: `claimed_${Date.now()}_${product.id}`,
            userId: user.uid,
            userEmail: user.email || '',
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            thumbnail: product.thumbnail || '',
            isFree: true,
            zipPassword: product.zipPassword || '',
            deliveryMethod: product.deliveryMethod || 'direct_upload',
            accessGrantedAt: new Date().toISOString(),
            downloadCount: 0,
            status: 'active'
          });
          localStorage.setItem(cacheKey, JSON.stringify(existing));
          localStorage.setItem(`mg_cache_entitlements_${user.uid}`, JSON.stringify(existing));
          sessionStorage.setItem(`mg_cache_entitlements_${user.uid}`, JSON.stringify(existing));
          sessionStorage.setItem('mg_cache_entitlements_current', JSON.stringify(existing));
        }
        // Invalidate stale orders cache so AccountPage fetches fresh order record immediately
        localStorage.removeItem(`mg_user_orders_${user.uid}`);
      } catch {}
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });

      setDownloadSuccessMessage('Item claimed! It has also been saved to your Pixzen BD Library.');
      setShowDownloadModal(true);
    } catch (e: any) {
      console.error("Free download error:", e);
      alert("ডাউনলোড রেকর্ড সেভ করতে সমস্যা হয়েছে: " + (e?.message || 'Unknown error'));
    } finally {
      setDownloading(false);
    }
  };

  const handlePaidDownloadAccess = async () => {
    if (!product) return;
    if (requiresVersionSelection) return;
    if (!user) {
      navigate('/login?redirect=/product/' + product.slug);
      return;
    }

    setDownloading(true);
    try {
      await recordDownloadEvent('direct_entitlement', product.id, user.uid);
      

      setShowDownloadModal(true);
    } catch (e: any) {
      alert("Failed to initiate file download: " + e.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product || !commentInput.trim()) return;

    setReviewSubmitting(true);
    try {
      await createReview({
        productId: product.id,
        productName: product.name,
        userId: user.uid,
        userName: user.displayName || user.email?.split('@')[0] || 'Customer',
        userEmail: user.email || '',
        rating: ratingInput,
        comment: commentInput.trim(),
        isVerifiedPurchase: hasEntitlement
      });
      setReviewSubmitted(true);
      setCommentInput('');
      const revs = await getProductReviews(product.id);
      setReviews(revs);
    } catch (e: any) {
      alert("Failed to post review: " + e.message);
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 max-w-[460px] w-full aspect-[4/3] bg-slate-200 rounded-3xl mx-auto lg:mx-0" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-6 bg-slate-200 rounded w-1/4" />
            <div className="h-32 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20">
        <EmptyState
          title="Product Not Found"
          description="The requested digital resource does not exist or may have been archived."
          actionLabel="Return to Catalog"
          actionHref="/shop"
        />
      </div>
    );
  }

  const isFavorited = isInWishlist(product.id);
  const inCart = isInCart(product.id);
  const assetMeta = getAssetKindMeta(product);
  const allImages = [product.thumbnail, ...(product.previews || [])].filter(Boolean);
  const activeVersions =
    product.productType === 'software' &&
    product.hasMultipleVersions &&
    Array.isArray(product.versions)
      ? product.versions.filter((v) => v.label && v.downloadUrl)
      : [];
  const selectedVersion =
    activeVersions.find((v) => v.id === selectedVersionId) || null;
  const requiresVersionSelection = activeVersions.length > 0 && !selectedVersion;
  const activeDownloadHref =
    activeVersions.length > 0
      ? selectedVersion?.downloadUrl || ''
      : product.googleDriveUrl || product.fileMetadata?.downloadUrl || '';

  return (
    <div className="max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-8 sm:space-y-12">
      
      {/* ================= MAIN PRODUCT DETAIL SECTION ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        
        {/* ================= LEFT COLUMN: MAIN PRODUCT POSTER & GALLERY ================= */}
        <div className="lg:col-span-5 space-y-4 max-w-[460px] lg:max-w-[480px] mx-auto w-full">
          
          {/* Main Poster Container (Desktop cursor-pan zoom + Mobile tap-to-zoom lightbox) */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Zoom product image"
            onClick={() => setIsZoomOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsZoomOpen(true);
              }
            }}
            onMouseEnter={() => {
              if (typeof window !== 'undefined' && !window.matchMedia?.('(pointer: coarse)').matches) {
                setIsHoverZoom(true);
              }
            }}
            onMouseMove={(e) => {
              if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
              setZoomOrigin({ x, y });
              if (!isHoverZoom) setIsHoverZoom(true);
            }}
            onMouseLeave={() => {
              setIsHoverZoom(false);
              setZoomOrigin({ x: 50, y: 50 });
            }}
            className="relative group rounded-3xl border border-slate-200/90 overflow-hidden bg-white shadow-sm aspect-[4/3] w-full flex items-center justify-center cursor-zoom-in select-none"
          >
            {isNonStandardRatio && (
              <img
                src={selectedImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-75 pointer-events-none"
              />
            )}
            <img
              src={selectedImage}
              alt={product.name}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth && naturalHeight) {
                  setIsNonStandardRatio(Math.abs(naturalWidth / naturalHeight - 4 / 3) > 0.2);
                }
              }}
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: isHoverZoom ? 'scale(1.85)' : 'scale(1)',
              }}
              className={`relative z-10 w-full h-full ${isNonStandardRatio ? 'object-contain' : 'object-cover'} transition-transform duration-150 ease-out pointer-events-none`}
            />

            {product.isFree && Boolean(product.showFreeBadge) && (
              <span className="absolute top-3 left-3 sm:top-4 sm:left-4 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-emerald-600 text-white font-extrabold text-[11px] sm:text-xs shadow-md tracking-wider z-10 pointer-events-none">
                FREE DOWNLOAD
              </span>
            )}
          </div>

          {/* Thumbnails row if multiple preview images exist */}
          {allImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                    selectedImage === img ? 'border-purple-600 ring-4 ring-purple-100 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="Thumbnail preview" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ================= RIGHT COLUMN: DETAILS, PRICE, ACTIONS & TRUST BADGES ================= */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-5">

          {/* Category & Asset Type Pills + Quick Breadcrumb */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${assetMeta.chipClass}`}>
              <Layers className="w-3 h-3" />
              <span>{formatCategoryDisplayName(product.categoryName) || assetMeta.label}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <CheckCircle2 className="w-3 h-3" />
              <span>In Stock • Instant Digital</span>
            </span>
          </div>

          {/* Product Title (Full Width - No awkward floating icon) */}
          <h1 className="text-xl sm:text-3xl lg:text-[30px] font-black text-slate-900 tracking-tight leading-snug">
            {product.name}
          </h1>

          {/* Price Block */}
          <div className="flex items-center gap-3 flex-wrap pb-3 border-b border-slate-100">
            {product.isFree ? (
              <div className="flex items-center gap-2">
                <span className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">
                  FREE
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                  100% Free Resource
                </span>
              </div>
            ) : (
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-[#7a00ea] tracking-tight">
                  ৳{product.price.toLocaleString()}
                </span>
                {product.comparePrice && product.comparePrice > product.price ? (
                  <>
                    <span className="text-sm sm:text-base font-bold text-slate-400 line-through">
                      ৳{product.comparePrice.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[11px] font-extrabold">
                      Save {Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)}%
                    </span>
                  </>
                ) : null}
              </div>
            )}
          </div>

          {/* Short Description */}
          {product.shortDescription && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {product.shortDescription}
            </p>
          )}

          {/* Quick Asset Specs Chips (Formats, File Size, Compatibility) */}
          {(product.formats?.length > 0 || product.fileSizeText || product.compatibility) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/70 text-xs">
              {product.formats && product.formats.length > 0 && (
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#7a00ea] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Formats</span>
                    <span className="font-bold text-slate-800 truncate block">{product.formats.join(', ')}</span>
                  </div>
                </div>
              )}
              {product.fileSizeText && (
                <div className="flex items-center gap-2 min-w-0">
                  <HardDrive className="w-4 h-4 text-[#7a00ea] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">File Size</span>
                    <span className="font-bold text-slate-800 truncate block">{product.fileSizeText}</span>
                  </div>
                </div>
              )}
              {product.compatibility && (
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#7a00ea] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Compatibility</span>
                    <span className="font-bold text-slate-800 truncate block">{product.compatibility}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Multi-Version Selector Tabs (Software Multi-Version Mode e.g. 2024–2026) */}
          {activeVersions.length > 0 && (
            <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 transition-colors ${
              requiresVersionSelection
                ? 'bg-purple-50/50 border-purple-200'
                : 'bg-slate-50/90 border-slate-200/90'
            }`}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#7a00ea]" />
                  <span>Select Version:</span>
                </span>
                {selectedVersion?.fileSize ? (
                  <span className="text-[11px] font-bold text-slate-600 bg-white px-2.5 py-0.5 rounded-md border border-slate-200">
                    Size: {selectedVersion.fileSize}
                  </span>
                ) : requiresVersionSelection && (product.isFree || hasEntitlement) ? (
                  <span className="text-[10.5px] font-bold text-[#7a00ea] bg-purple-100/90 px-2.5 py-0.5 rounded-md">
                    ডাউনলোড করতে ভার্সন সিলেক্ট করুন
                  </span>
                ) : !product.isFree && !hasEntitlement ? (
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-md">
                    সব ভার্সন এক সাথেই পাবেন
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {activeVersions.map((ver) => {
                  const isSelected = selectedVersion?.id === ver.id;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedVersionId(ver.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-md shadow-purple-600/20'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300 hover:bg-purple-50/60'
                      }`}
                    >
                      <span>{ver.label}</span>
                      {ver.fileSize && (
                        <span className={`text-[10px] font-semibold ${isSelected ? 'text-purple-100' : 'text-slate-400'}`}>
                          ({ver.fileSize})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Primary Action Button + Wishlist Heart Side-by-Side */}
          <div className="pt-1 space-y-3">
            {hasEntitlement && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>You have purchased access to this product. Download your source files anytime below:</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 sm:gap-3">
              {hasEntitlement ? (
                <button
                  type="button"
                  onClick={handlePaidDownloadAccess}
                  disabled={downloading || requiresVersionSelection}
                  className={`flex-1 h-12 sm:h-13 flex items-center justify-center gap-2 px-5 rounded-2xl font-extrabold text-sm transition-all ${
                    requiresVersionSelection
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {downloading
                      ? 'Preparing file...'
                      : requiresVersionSelection
                      ? 'আগে ভার্সন সিলেক্ট করুন (Select Version)'
                      : `${product.customButtonText || (product.productType === 'game' ? 'Download Game' : product.productType === 'software' ? 'Download Software' : product.productType === 'template' ? 'Download Template' : 'Download Source File')}${selectedVersion ? ` (${selectedVersion.label})` : ''}`}
                  </span>
                </button>
              ) : product.isFree ? (
                <button
                  type="button"
                  onClick={() => handleFreeDownload()}
                  disabled={downloading || requiresVersionSelection}
                  className={`flex-1 h-12 sm:h-13 flex items-center justify-center gap-2 px-5 rounded-2xl font-extrabold text-sm transition-all ${
                    requiresVersionSelection
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {downloading
                      ? 'Processing...'
                      : requiresVersionSelection
                      ? 'আগে ভার্সন সিলেক্ট করুন (Select Version)'
                      : `${product.customButtonText || (product.productType === 'game' ? 'Download Free Game' : product.productType === 'software' ? 'Download Free Software' : product.productType === 'template' ? 'Download Free Template' : 'Download Free Resource')}${selectedVersion ? ` (${selectedVersion.label})` : ''}`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product);
                    if (!user) {
                      navigate('/login?redirect=' + encodeURIComponent('/checkout'));
                      return;
                    }
                    navigate('/checkout');
                  }}
                  className="flex-1 h-12 sm:h-13 px-6 rounded-2xl bg-gradient-to-r from-[#7a00ea] to-indigo-600 hover:from-[#6800c9] hover:to-indigo-700 text-white font-black text-sm sm:text-base shadow-lg shadow-purple-600/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 stroke-[2.2]" />
                  <span>Buy Now — ৳{product.price.toLocaleString()}</span>
                </button>
              )}

              {/* Wishlist Heart Button Placed Right Beside Main CTA */}
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setAuthModalOpen(true);
                    return;
                  }
                  toggleWishlist(product);
                }}
                className={`h-12 sm:h-13 px-4 sm:px-5 rounded-2xl border-2 transition-all shrink-0 flex items-center justify-center gap-1.5 font-bold text-xs cursor-pointer active:scale-95 ${
                  isFavorited
                    ? 'border-rose-300 bg-rose-50 text-rose-600 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/60 text-slate-600 hover:text-[#7a00ea]'
                }`}
                title={isFavorited ? 'Saved in Wishlist' : 'Save to Wishlist'}
                aria-label="Add to Wishlist"
              >
                <Heart className={`w-5 h-5 transition-transform ${isFavorited ? 'fill-rose-500 text-rose-500 scale-110' : ''}`} />
                <span className="hidden sm:inline">{isFavorited ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>

            {downloadSuccessMessage && (
              <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-xl text-center">
                {downloadSuccessMessage}
              </div>
            )}
          </div>

          {/* Value Proposition Trust Badges Bar */}
          <div className="grid grid-cols-3 py-3 sm:py-3.5 px-1 sm:px-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 divide-x divide-slate-200/70">
            
            {/* 100% Genuine */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-100/80 text-[#7a00ea] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
              </div>
              <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                100% Genuine
              </span>
            </div>

            {/* Fast Delivery */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-100/80 text-[#7a00ea] flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
              </div>
              <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                Fast Delivery
              </span>
            </div>

            {/* Live Support */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-100/80 text-[#7a00ea] flex items-center justify-center shrink-0">
                <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
              </div>
              <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                Live Support
              </span>
            </div>

          </div>

        </div>

      </div>

      {/* ================= BOTTOM TABS SECTION (MATCHING SCREENSHOT) ================= */}
      <div className="space-y-6 pt-4">
        
        {/* Tab Buttons (Description | Additional information | Reviews) */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto no-scrollbar scroll-smooth">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'description'
                ? 'bg-[#7a00ea] text-white shadow-md shadow-purple-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            Description
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('additional')}
            className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'additional'
                ? 'bg-[#7a00ea] text-white shadow-md shadow-purple-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            Additional information
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'reviews'
                ? 'bg-[#7a00ea] text-white shadow-md shadow-purple-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            Reviews ({reviews.length})
          </button>
        </div>

        {/* Tab Content Box */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-xs min-h-[220px]">
          
          {/* TAB 1: DESCRIPTION */}
          {activeTab === 'description' && (
            <div className="space-y-6">
              <div className="prose prose-slate max-w-none text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description || product.shortDescription}
              </div>

              {product.bundleContents && (
                <div className="pt-6 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">What is Included in Package:</h3>
                  <div className="bg-slate-50 p-4 rounded-2xl text-xs sm:text-sm text-slate-700 whitespace-pre-line border border-slate-200">
                    {product.bundleContents}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADDITIONAL INFORMATION */}
          {activeTab === 'additional' && (() => {
            const specs = getProductDisplaySpecs(product, productCategory);
            const infoRows = [
              { label: 'Category', value: formatCategoryDisplayName(product.categoryName) },
              { label: 'File Formats', value: specs.formatsText },
              { label: specs.compatibilityLabel, value: specs.compatibilityText },
              ...(product.fileSizeText
                ? [{ label: 'File Size', value: product.fileSizeText }]
                : selectedVersion?.fileSize
                ? [{ label: 'File Size', value: `${selectedVersion.fileSize} (${selectedVersion.label})` }]
                : []),
              ...(product.version
                ? [{ label: specs.versionLabel, value: product.version }]
                : activeVersions.length > 0
                ? [{ label: 'Available Versions', value: activeVersions.map((v) => v.label).join(', ') }]
                : []),
              { label: 'Delivery Method', value: specs.deliveryText },
              ...(product.licenseTerms ? [{ label: 'License', value: product.licenseTerms }] : [])
            ];

            return (
              <div className="max-w-2xl">
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <tbody className="divide-y divide-slate-100">
                    {infoRows.map((row, idx) => (
                      <tr key={row.label} className={idx % 2 === 0 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td className="py-3 px-4 font-bold text-slate-700 w-1/3">{row.label}</td>
                        <td className="py-3 px-4 text-slate-600">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}

          {/* TAB 3: CUSTOMER REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-base font-bold text-slate-900">Customer Feedback ({reviews.length})</h3>
                <p className="text-xs text-slate-500 mt-0.5">Reviews from verified purchasers</p>
              </div>

              {reviews.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs font-medium">
                  There are no reviews yet. Be the first to review this product!
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{rev.userName}</span>
                          {rev.isVerifiedPurchase && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">
                              Verified
                            </span>
                          )}
                        </div>
                        <div className="flex text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Leave Review Form */}
              <div className="pt-6 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-800 mb-3">Add a Review</h4>
                {user ? (
                  reviewSubmitted ? (
                    <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                      Thank you! Your review has been submitted successfully.
                    </div>
                  ) : (
                    <form onSubmit={handleReviewSubmit} className="space-y-3 max-w-xl">
                      <div className="flex items-center gap-3">
                        <label className="text-xs text-slate-600 font-semibold">Your Rating:</label>
                        <select
                          value={ratingInput}
                          onChange={(e) => setRatingInput(Number(e.target.value))}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800"
                        >
                          <option value={5}>5 Stars - Excellent</option>
                          <option value={4}>4 Stars - Very Good</option>
                          <option value={3}>3 Stars - Good</option>
                          <option value={2}>2 Stars - Fair</option>
                          <option value={1}>1 Star - Poor</option>
                        </select>
                      </div>
                      <textarea
                        rows={3}
                        required
                        placeholder="Write your review about this product..."
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <button
                        type="submit"
                        disabled={reviewSubmitting}
                        className="px-5 py-2.5 bg-[#7a00ea] hover:bg-[#6c00d4] text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        {reviewSubmitting ? "Submitting..." : "Submit Review"}
                      </button>
                    </form>
                  )
                ) : (
                  <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <Link to="/login" className="text-purple-600 font-bold hover:underline">Log in to your account</Link> to leave a verified review.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ================= RELATED PRODUCTS ================= */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Related Products in {formatCategoryDisplayName(product.categoryName)}</h2>
            <Link to="/shop" className="text-xs sm:text-sm font-semibold text-purple-600 hover:text-purple-700">
              View Catalog →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* ================= POSTER ZOOM / LIGHTBOX MODAL ================= */}
      {isZoomOpen && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => {
            setIsZoomOpen(false);
            setModalZoomed(false);
          }}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90dvh] bg-slate-950 rounded-2xl sm:rounded-3xl overflow-auto p-2 shadow-2xl border border-white/20 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setIsZoomOpen(false);
                setModalZoomed(false);
              }}
              className="fixed sm:absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black transition-all shadow-md border border-white/20 cursor-pointer"
              aria-label="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedImage}
              alt={product.name}
              onClick={() => setModalZoomed((z) => !z)}
              className={`rounded-xl sm:rounded-2xl transition-transform duration-200 select-none ${
                modalZoomed
                  ? 'w-[165%] max-w-none cursor-zoom-out'
                  : 'w-full h-auto max-h-[84dvh] object-contain cursor-zoom-in'
              }`}
            />
          </div>
        </div>,
        document.body
      )}

      {/* ================= DOWNLOAD SUCCESS & ZIP PASSWORD MODAL ================= */}
      {showDownloadModal && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setShowDownloadModal(false)}
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative space-y-4 animate-in zoom-in-95 duration-200 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
          >
            {/* Close Button */}
            <button
              onClick={() => setShowDownloadModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header Icon & Title */}
            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                ডাউনলোড ও ফাইল এক্সেস
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {product.name}
              </p>
            </div>

            {/* Direct Download Button (Always accessible) */}
            {activeDownloadHref && (
              <a
                href={activeDownloadHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>
                  {selectedVersion
                    ? `${selectedVersion.label} ভার্সন ডাউনলোড করুন (Google Drive)`
                    : 'ফাইলটি ডাউনলোড করুন (Google Drive Link)'}
                </span>
              </a>
            )}

            {/* ZIP Password Notice (If Product has Password) */}
            {product.zipPassword && (
              <div className="space-y-3 p-4 bg-purple-50/80 border border-purple-200/90 rounded-2xl">
                <div className="flex items-start gap-2.5">
                  <KeyRound className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    ফাইলটি <strong className="text-purple-950 font-black">ZIP / RAR</strong> আকারে রয়েছে। ফাইলটি আনজিপ (Unzip/Extract) করতে নিচের <strong className="text-purple-950 font-black">পাসওয়ার্ডটি</strong> প্রয়োজন হবে:
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-purple-200 flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Unzip Password</span>
                    <span className="font-mono text-2xl font-black text-[#7a00ea] tracking-widest select-all">
                      {product.zipPassword}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(product.zipPassword || '');
                      setCopiedZipPass(true);
                      setTimeout(() => setCopiedZipPass(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                  >
                    {copiedZipPass ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>পাসওয়ার্ড কপি</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* How to Use / Extract / Run Instructions */}
            <div className="p-4 bg-blue-50/80 border border-blue-200/90 rounded-2xl text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-blue-950">
                <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                <span>কিভাবে কি করতে হবে / নির্দেশাবলী:</span>
              </div>
              
              {product.downloadInstructions ? (
                <div className="text-slate-700 leading-relaxed font-medium whitespace-pre-line bg-white/70 p-3 rounded-xl border border-blue-100">
                  {product.downloadInstructions}
                </div>
              ) : (
                <ol className="list-decimal list-inside space-y-1.5 text-slate-700 font-medium leading-relaxed">
                  <li>ওপরের সবুজ বাটনে ক্লিক করে ফাইলটি ডাউনলোড করে নিন।</li>
                  {product.zipPassword && (
                    <li>ফাইলটি আনজিপ (Extract) করার সময় ওপরের পাসওয়ার্ডটি দিন।</li>
                  )}
                  {product.productType === 'game' ? (
                    <li>আনজিপ করার পর ভেতরের <strong className="font-mono text-blue-700">Setup.exe</strong> বা গেম ফাইলটি রান করে খেলা শুরু করুন।</li>
                  ) : product.productType === 'software' ? (
                    <li>আনজিপ করার পর <strong className="font-mono text-blue-700">Setup / Installer</strong> ফাইলটি ওপেন করে ইন্সটল সম্পন্ন করুন।</li>
                  ) : (
                    <li>ফাইলটি আপনার ডিভাইসে ওপেন করে ডিজাইন শুরু করুন।</li>
                  )}
                </ol>
              )}
            </div>

            {/* Notification Badge */}
            {user && (
              <div className="p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-xl text-[11px] text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>আইটেমটি আপনার <strong>Pixzen BD Library</strong>-তেও সংরক্ষণ করা হয়েছে।</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              {user && (
                <Link
                  to="/account/downloads"
                  className="w-full py-2.5 px-4 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 text-center"
                >
                  <span>Pixzen BD Library দেখুন</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                ঠিক আছে, বন্ধ করুন
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Login Required Modal for Wishlist */}
      <LoginRequiredModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        type="wishlist"
      />

    </div>
  );
};
