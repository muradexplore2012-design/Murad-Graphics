import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  Sparkles, 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2,
  Mail,
  MessageSquare,
  Palette,
  Monitor,
  Gamepad2,
  Gift,
  LayoutGrid,
  Brush,
  Image as ImageIcon
} from 'lucide-react';
import { 
  getProducts, 
  getCategories, 
  getBanners,
  getSiteSettings 
} from '../../services/api';
import { Product, Category, Banner } from '../../types';
import { ProductCard } from '../../components/ui/ProductCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProductCardSkeleton } from '../../components/ui/Skeletons';
import { CategoryIcon } from '../../components/ui/CategoryIcon';
import { useSEO } from '../../hooks/useSEO';
import { getProductAssetKind } from '../../utils/productClassify';

export const HomePage: React.FC = () => {
  useSEO({
    title: 'Vyrqonix | Graphic Resources, Software & Game - Free Download',
    description: 'Download free games, graphic design templates, PC software, Adobe Illustrator files, mockups, vectors, and digital assets at Vyrqonix.',
    keywords: 'vyrqonix, Free Game Download, Free Design, PC Software, Free Software Download, Adobe Illustrator, Graphic Resources, Game Download, Templates, Bangladesh',
    canonical: '/'
  });
  const [allProducts, setAllProducts] = useState<Product[]>(() => {
    try {
      const saved = sessionStorage.getItem('mg_cache_home_products') || localStorage.getItem('mg_cache_home_products') || sessionStorage.getItem('mg_cache_home_featured');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const saved = sessionStorage.getItem('mg_client_categories_cache') || localStorage.getItem('mg_client_categories_cache');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [sliderBanners, setSliderBanners] = useState<Banner[]>(() => {
    try {
      const saved = localStorage.getItem('mg_cache_home_sliders') || sessionStorage.getItem('mg_cache_home_sliders');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  });
  const [sideTopPoster, setSideTopPoster] = useState<Banner | null>(() => {
    try {
      const saved = localStorage.getItem('mg_cache_home_top_poster') || sessionStorage.getItem('mg_cache_home_top_poster');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [sideBottomLeftPoster, setSideBottomLeftPoster] = useState<Banner | null>(() => {
    try {
      const saved = localStorage.getItem('mg_cache_home_bl_poster') || sessionStorage.getItem('mg_cache_home_bl_poster');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [sideBottomRightPoster, setSideBottomRightPoster] = useState<Banner | null>(() => {
    try {
      const saved = localStorage.getItem('mg_cache_home_br_poster') || sessionStorage.getItem('mg_cache_home_br_poster');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [allProductsCardImage, setAllProductsCardImage] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('mg_site_settings_cache');
      if (saved) {
        const s = JSON.parse(saved);
        if (s.allProductsImage) return s.allProductsImage;
      }
    } catch {}
    return '/categories/all-products.png';
  });
  const [loading, setLoading] = useState<boolean>(() => {
    try {
      const saved = sessionStorage.getItem('mg_cache_home_products') || localStorage.getItem('mg_cache_home_products') || sessionStorage.getItem('mg_cache_home_featured');
      if (saved && JSON.parse(saved).length > 0) return false;
    } catch {}
    return true;
  });

  // Hero Slider State (smooth fade & slide)
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeAssetTab, setActiveAssetTab] = useState<'all' | 'design' | 'brushes' | 'png' | 'software' | 'game' | 'free'>('all');
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollCategoriesLeft, setCanScrollCategoriesLeft] = useState(false);
  const [canScrollCategoriesRight, setCanScrollCategoriesRight] = useState(false);
  const [hasCategoriesOverflow, setHasCategoriesOverflow] = useState(false);

  useEffect(() => {
    const handleSettingsUpdate = (e: any) => {
      if (e.detail?.allProductsImage) {
        setAllProductsCardImage(e.detail.allProductsImage);
      }
    };
    window.addEventListener('mg_site_settings_updated', handleSettingsUpdate);
    return () => window.removeEventListener('mg_site_settings_updated', handleSettingsUpdate);
  }, []);

  useEffect(() => {
    let isMounted = true;

    // 1. FAST BANNER LOADING: Fetch banners immediately without waiting for products
    const loadBannersImmediate = async (forceRefresh = false) => {
      try {
        const bannerList = await getBanners(true, forceRefresh);
        if (!isMounted) return;

        const sliders: Banner[] = [];
        let topPoster: Banner | null = null;
        let blPoster: Banner | null = null;
        let brPoster: Banner | null = null;
        const generalPosters: Banner[] = [];

        bannerList.forEach((b) => {
          if (b.placement === 'side_top') {
            topPoster = b;
          } else if (b.placement === 'side_bottom_left') {
            blPoster = b;
          } else if (b.placement === 'side_bottom_right') {
            brPoster = b;
          } else if (b.placement === 'poster') {
            generalPosters.push(b);
          } else {
            sliders.push(b);
          }
        });

        if (!topPoster && generalPosters.length > 0) topPoster = generalPosters[0];
        if (!blPoster && generalPosters.length > 1) blPoster = generalPosters[1];
        if (!brPoster && generalPosters.length > 2) brPoster = generalPosters[2];

        setSliderBanners(sliders);
        setSideTopPoster(topPoster);
        setSideBottomLeftPoster(blPoster);
        setSideBottomRightPoster(brPoster);

        try {
          localStorage.setItem('mg_cache_home_sliders', JSON.stringify(sliders));
          sessionStorage.setItem('mg_cache_home_sliders', JSON.stringify(sliders));
          if (topPoster) {
            localStorage.setItem('mg_cache_home_top_poster', JSON.stringify(topPoster));
            sessionStorage.setItem('mg_cache_home_top_poster', JSON.stringify(topPoster));
          } else {
            localStorage.removeItem('mg_cache_home_top_poster');
            sessionStorage.removeItem('mg_cache_home_top_poster');
          }
          if (blPoster) {
            localStorage.setItem('mg_cache_home_bl_poster', JSON.stringify(blPoster));
            sessionStorage.setItem('mg_cache_home_bl_poster', JSON.stringify(blPoster));
          } else {
            localStorage.removeItem('mg_cache_home_bl_poster');
            sessionStorage.removeItem('mg_cache_home_bl_poster');
          }
          if (brPoster) {
            localStorage.setItem('mg_cache_home_br_poster', JSON.stringify(brPoster));
            sessionStorage.setItem('mg_cache_home_br_poster', JSON.stringify(brPoster));
          } else {
            localStorage.removeItem('mg_cache_home_br_poster');
            sessionStorage.removeItem('mg_cache_home_br_poster');
          }
        } catch {}
      } catch (err) {
        console.error("Error loading banners fast:", err);
      }
    };

    // 2. Run instant banner loading
    loadBannersImmediate();

    // 3. Fetch products and categories catalog
    const fetchCatalog = async () => {
      try {
        const [activeProducts, cats, siteSet] = await Promise.all([
          getProducts({ onlyActive: true }),
          getCategories(true),
          getSiteSettings().catch(() => null)
        ]);

        if (!isMounted) return;

        if (siteSet?.allProductsImage) {
          setAllProductsCardImage(siteSet.allProductsImage);
        }

        const sortedProducts = [...activeProducts].sort((a, b) => {
          const aPinned = Boolean(a.isPinned);
          const bPinned = Boolean(b.isPinned);
          if (aPinned && !bPinned) return -1;
          if (!aPinned && bPinned) return 1;
          if (aPinned && bPinned) {
            const pinDiff = new Date(b.pinnedAt || b.updatedAt || b.createdAt || 0).getTime() - new Date(a.pinnedAt || a.updatedAt || a.createdAt || 0).getTime();
            if (pinDiff !== 0) return pinDiff;
          }
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });

        setAllProducts(sortedProducts);
        setCategories(cats);

        try {
          sessionStorage.setItem('mg_cache_home_products', JSON.stringify(sortedProducts));
          localStorage.setItem('mg_cache_home_products', JSON.stringify(sortedProducts));
          sessionStorage.setItem('mg_client_categories_cache', JSON.stringify(cats));
          localStorage.setItem('mg_client_categories_cache', JSON.stringify(cats));
        } catch {}
      } catch (e) {
        console.error("Error loading homepage catalog:", e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCatalog();

    // 4. Live sync when banners are updated from admin panel
    const handleBannersSync = () => {
      loadBannersImmediate(true);
    };
    window.addEventListener('mg_banners_updated', handleBannersSync);
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'mg_banners_last_updated' || e.key?.startsWith('mg_cache_home_')) {
        loadBannersImmediate(true);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => { 
      isMounted = false; 
      window.removeEventListener('mg_banners_updated', handleBannersSync);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Automatic hero slide interval if multiple sliders exist (ONLY left hero slider slides!)
  useEffect(() => {
    if (sliderBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % sliderBanners.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [sliderBanners.length]);

  const handlePrevSlide = () => {
    if (sliderBanners.length <= 1) return;
    setCurrentSlide((prev) => (prev === 0 ? sliderBanners.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    if (sliderBanners.length <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % sliderBanners.length);
  };

  // Touch Swipe for mobile hero banner
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const distance = touchStartX - touchEndX;
    const minSwipeDistance = 45;
    if (distance > minSwipeDistance) {
      handleNextSlide();
    } else if (distance < -minSwipeDistance) {
      handlePrevSlide();
    }
  };

  const checkCategoryScroll = () => {
    const el = categoriesScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    // Only consider overflow if content exceeds viewport by at least 10px
    const overflow = scrollWidth > clientWidth + 10;
    setHasCategoriesOverflow(overflow);
    setCanScrollCategoriesLeft(overflow && scrollLeft > 10);
    setCanScrollCategoriesRight(overflow && scrollLeft + clientWidth < scrollWidth - 10);
  };

  useEffect(() => {
    const timer = setTimeout(checkCategoryScroll, 150);
    const el = categoriesScrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkCategoryScroll);
    }
    window.addEventListener('resize', checkCategoryScroll);

    return () => {
      clearTimeout(timer);
      if (el) el.removeEventListener('scroll', checkCategoryScroll);
      window.removeEventListener('resize', checkCategoryScroll);
    };
  }, [categories]);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesScrollRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      categoriesScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkCategoryScroll, 350);
    }
  };

  const { designProducts, brushProducts, pngProducts, softwareProducts, gameProducts, freeProducts } = useMemo(() => {
    const design: Product[] = [];
    const brushes: Product[] = [];
    const png: Product[] = [];
    const software: Product[] = [];
    const game: Product[] = [];
    const free: Product[] = [];

    allProducts.forEach((p) => {
      if (p.isFree) free.push(p);
      const kind = getProductAssetKind(p);
      if (kind === 'game') game.push(p);
      else if (kind === 'software') software.push(p);
      else if (kind === 'brushes') brushes.push(p);
      else if (kind === 'png') png.push(p);
      else design.push(p);
    });

    return {
      designProducts: design,
      brushProducts: brushes,
      pngProducts: png,
      softwareProducts: software,
      gameProducts: game,
      freeProducts: free,
    };
  }, [allProducts]);

  const assetSections = useMemo(
    () => [
      {
        key: 'design' as const,
        badge: 'Graphic Design',
        title: 'Design Resources',
        subtitle: 'Editable AI, EPS, PSD Templates, Calendars & Poster Designs',
        icon: Palette,
        iconBoxClass: 'bg-purple-100 text-[#7a00ea] border-purple-200',
        badgeTextClass: 'text-[#7a00ea]',
        linkClass: 'text-[#7a00ea] hover:text-[#5b00b8]',
        link: '/shop?productType=design',
        linkLabel: 'View All Design Resources',
        items: designProducts,
      },
      {
        key: 'brushes' as const,
        badge: 'Photoshop Tools',
        title: 'Photoshop Brushes',
        subtitle: 'High-quality ABR brush collections for Photoshop & creative artwork',
        icon: Brush,
        iconBoxClass: 'bg-amber-100 text-amber-600 border-amber-200',
        badgeTextClass: 'text-amber-600',
        linkClass: 'text-amber-600 hover:text-amber-700',
        link: '/shop?productType=brushes',
        linkLabel: 'View All Brushes',
        items: brushProducts,
      },
      {
        key: 'png' as const,
        badge: 'PNG Collections',
        title: 'PNG Pack',
        subtitle: 'High-resolution transparent PNG elements, effects & asset bundles',
        icon: ImageIcon,
        iconBoxClass: 'bg-teal-100 text-teal-600 border-teal-200',
        badgeTextClass: 'text-teal-600',
        linkClass: 'text-teal-600 hover:text-teal-700',
        link: '/shop?productType=png',
        linkLabel: 'View All PNG Packs',
        items: pngProducts,
      },
      {
        key: 'software' as const,
        badge: 'Software Collection',
        title: 'Software & PC Tools',
        subtitle: 'Verified editing suites, creative software & Windows utilities',
        icon: Monitor,
        iconBoxClass: 'bg-sky-100 text-sky-600 border-sky-200',
        badgeTextClass: 'text-sky-600',
        linkClass: 'text-sky-600 hover:text-sky-700',
        link: '/shop?productType=software',
        linkLabel: 'View All Software',
        items: softwareProducts,
      },
      {
        key: 'game' as const,
        badge: 'Gaming Zone',
        title: 'PC Games Collection',
        subtitle: 'Tested offline PC games, repacks & simulator titles',
        icon: Gamepad2,
        iconBoxClass: 'bg-indigo-100 text-indigo-600 border-indigo-200',
        badgeTextClass: 'text-indigo-600',
        linkClass: 'text-indigo-600 hover:text-indigo-700',
        link: '/shop?productType=game',
        linkLabel: 'View All PC Games',
        items: gameProducts,
      },
    ],
    [designProducts, brushProducts, pngProducts, softwareProducts, gameProducts]
  );

  const visibleSections =
    activeAssetTab === 'all'
      ? assetSections.filter((s) => s.items.length > 0)
      : activeAssetTab === 'free'
      ? [
          {
            key: 'free' as const,
            badge: '100% Free',
            title: 'Free Digital Assets',
            subtitle: 'Claim free design files, software & PC games directly',
            icon: Gift,
            iconBoxClass: 'bg-emerald-100 text-emerald-600 border-emerald-200',
            badgeTextClass: 'text-emerald-600',
            linkClass: 'text-emerald-600 hover:text-emerald-700',
            link: '/shop?type=free',
            linkLabel: 'View All Free Items',
            items: freeProducts,
          },
        ]
      : assetSections.filter((s) => s.key === activeAssetTab);

  const filterTabs = [
    { id: 'all' as const, label: 'All Assets', shortLabel: 'All Assets', count: allProducts.length, icon: LayoutGrid },
    { id: 'design' as const, label: 'Design Resources', shortLabel: 'Design', count: designProducts.length, icon: Palette },
    ...(brushProducts.length > 0
      ? [{ id: 'brushes' as const, label: 'Photoshop Brushes', shortLabel: 'Brushes', count: brushProducts.length, icon: Brush }]
      : []),
    ...(pngProducts.length > 0
      ? [{ id: 'png' as const, label: 'PNG Pack', shortLabel: 'PNG Pack', count: pngProducts.length, icon: ImageIcon }]
      : []),
    { id: 'software' as const, label: 'Software & Tools', shortLabel: 'Software', count: softwareProducts.length, icon: Monitor },
    { id: 'game' as const, label: 'PC Games', shortLabel: 'PC Games', count: gameProducts.length, icon: Gamepad2 },
  ];

  return (
    <div className="space-y-8 sm:space-y-12 pb-16 sm:pb-20">
      
      {/* ================= HERO SECTION (LEFT MAIN SLIDER + RIGHT PROMO POSTERS) ================= */}
      <section className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
          
          {/* ================= LEFT: MAIN HERO SLIDER (Circled Section - ONLY THIS SLIDES) ================= */}
          <div className="lg:col-span-8">
            <div 
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="relative w-full aspect-[1024/440] min-h-[145px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm border border-slate-200/80 bg-slate-950 group"
            >
              
              {/* Empty / Loading Skeleton */}
              {sliderBanners.length === 0 && (
                <div className="w-full h-full bg-slate-900/90 animate-pulse flex items-center justify-center">
                  <div className="w-10 h-10 rounded-2xl bg-slate-800/80 animate-pulse" />
                </div>
              )}

              {/* Slider Slides with Smooth Fade/Slide */}
              {sliderBanners.map((slide, index) => {
                const isActive = index === currentSlide;
                const isExternal = slide.ctaLink?.startsWith('http');
                return (
                  <div
                    key={slide.id}
                    className={`absolute inset-0 w-full h-full transition-all duration-700 ease-in-out ${
                      isActive 
                        ? 'opacity-100 scale-100 pointer-events-auto z-10' 
                        : 'opacity-0 scale-105 pointer-events-none z-0'
                    }`}
                  >
                    {isExternal ? (
                      <a href={slide.ctaLink} target="_blank" rel="noopener noreferrer" className="block w-full h-full overflow-hidden">
                        <img
                          src={slide.imageUrl}
                          alt={slide.title || 'Vyrqonix Banner'}
                          loading={index === 0 ? "eager" : "lazy"}
                          decoding="async"
                          className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${slide.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                        />
                      </a>
                    ) : (
                      <Link to={slide.ctaLink || '/shop'} className="block w-full h-full overflow-hidden">
                        <img
                          src={slide.imageUrl}
                          alt={slide.title || 'Vyrqonix Banner'}
                          loading={index === 0 ? "eager" : "lazy"}
                          decoding="async"
                          className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${slide.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                        />
                      </Link>
                    )}
                  </div>
                );
              })}

              {/* Navigation Arrows for Slider (Desktop only; hidden on mobile touch devices) */}
              {sliderBanners.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    className="hidden md:flex absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-95 shadow-md"
                    aria-label="Previous Slide"
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSlide}
                    className="hidden md:flex absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-95 shadow-md"
                    aria-label="Next Slide"
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  {/* Pure Micro Dot indicators - Lower down and smaller */}
                  <div className="absolute bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 sm:gap-1.5">
                    {sliderBanners.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentSlide(i)}
                        className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          i === currentSlide
                            ? 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)] scale-125'
                            : 'bg-white/40 hover:bg-white/80'
                        }`}
                        aria-label={`Go to slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}

            </div>
          </div>

          {/* ================= MOBILE VIEW: TRUST BADGES BAR ================= */}
          <div className="lg:hidden col-span-1 mt-3 sm:mt-5 mb-1">
            <div className="grid grid-cols-3 py-2.5 sm:py-3.5 px-1 sm:px-4 rounded-2xl bg-white border border-purple-100/70 shadow-xs divide-x divide-slate-100">
              
              {/* 100% Genuine */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-50 text-[#7a00ea] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                </div>
                <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                  100% Genuine
                </span>
              </div>

              {/* Fast Delivery */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-50 text-[#7a00ea] flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                </div>
                <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                  Fast Delivery
                </span>
              </div>

              {/* Live Support */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 text-center sm:text-left min-w-0">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-purple-50 text-[#7a00ea] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                </div>
                <span className="font-bold text-[10px] sm:text-xs text-slate-800 truncate sm:whitespace-nowrap">
                  Live Support
                </span>
              </div>

            </div>
          </div>

          {/* ================= TABLET & DESKTOP: SIDE PROMO POSTERS (Fixed Promos, Does Not Slide) ================= */}
          <div className="hidden md:grid md:grid-cols-2 lg:block lg:col-span-4 relative h-full">
            <div className="md:contents lg:absolute lg:inset-0 lg:flex lg:flex-col lg:gap-3.5">
            
            {/* Top Poster (Wide banner - sleek & compact to align height) */}
            {sideTopPoster ? (
              <div className="w-full flex-[1.15] min-h-0 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm group relative bg-slate-950">
                {sideTopPoster.ctaLink?.startsWith('http') ? (
                  <a href={sideTopPoster.ctaLink} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                    <img
                      src={sideTopPoster.imageUrl}
                      alt={sideTopPoster.title || 'Special Promotion'}
                      loading="eager"
                      decoding="async"
                      className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideTopPoster.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                    />
                  </a>
                ) : (
                  <Link to={sideTopPoster.ctaLink || '/shop'} className="block w-full h-full">
                    <img
                      src={sideTopPoster.imageUrl}
                      alt={sideTopPoster.title || 'Special Promotion'}
                      loading="eager"
                      decoding="async"
                      className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideTopPoster.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                    />
                  </Link>
                )}
              </div>
            ) : (
              <div className="w-full flex-[1.3] min-h-0 rounded-2xl sm:rounded-3xl bg-slate-900/90 animate-pulse border border-slate-800" />
            )}

            {/* Bottom 2 Posters (Side by side) */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 flex-1 min-h-0">
              
              {/* Bottom Left Poster */}
              {sideBottomLeftPoster ? (
                <div className="w-full h-full rounded-xl sm:rounded-2xl lg:rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm group relative bg-slate-950">
                  {sideBottomLeftPoster.ctaLink?.startsWith('http') ? (
                    <a href={sideBottomLeftPoster.ctaLink} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                      <img
                        src={sideBottomLeftPoster.imageUrl}
                        alt={sideBottomLeftPoster.title || 'Deal'}
                        loading="eager"
                        decoding="async"
                        className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideBottomLeftPoster?.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                      />
                    </a>
                  ) : (
                    <Link to={sideBottomLeftPoster.ctaLink || '/shop'} className="block w-full h-full">
                      <img
                        src={sideBottomLeftPoster.imageUrl}
                        alt={sideBottomLeftPoster.title || 'Deal'}
                        loading="eager"
                        decoding="async"
                        className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideBottomLeftPoster?.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                      />
                    </Link>
                  )}
                </div>
              ) : (
                <div className="w-full h-full rounded-xl sm:rounded-2xl lg:rounded-3xl bg-slate-900/90 animate-pulse border border-slate-800" />
              )}

              {/* Bottom Right Poster */}
              {sideBottomRightPoster ? (
                <div className="w-full h-full rounded-xl sm:rounded-2xl lg:rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm group relative bg-slate-950">
                  {sideBottomRightPoster.ctaLink?.startsWith('http') ? (
                    <a href={sideBottomRightPoster.ctaLink} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                      <img
                        src={sideBottomRightPoster.imageUrl}
                        alt={sideBottomRightPoster.title || 'Deal'}
                        loading="eager"
                        decoding="async"
                        className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideBottomRightPoster?.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                      />
                    </a>
                  ) : (
                    <Link to={sideBottomRightPoster.ctaLink || '/shop'} className="block w-full h-full">
                      <img
                        src={sideBottomRightPoster.imageUrl}
                        alt={sideBottomRightPoster.title || 'Deal'}
                        loading="eager"
                        decoding="async"
                        className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${sideBottomRightPoster?.enableHoverZoom ? 'group-hover:scale-[1.018]' : 'scale-100'}`}
                      />
                    </Link>
                  )}
                </div>
              ) : (
                <div className="w-full h-full rounded-xl sm:rounded-2xl lg:rounded-3xl bg-slate-900/90 animate-pulse border border-slate-800" />
              )}

            </div>

            </div>
          </div>

        </div>
      </section>

      {/* ================= CATEGORIES SECTION (CAROUSEL SLIDER WITH OVERFLOW-ONLY ARROWS) ================= */}
      {categories.length > 0 && (
        <section className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header: Collections */}
          <div className="flex items-center justify-between mb-2 sm:mb-2.5">
            <h2 className="text-xs sm:text-sm font-bold text-purple-600 uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> Collections
            </h2>
            <Link to="/shop" className="text-xs sm:text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1 group">
              View All <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="relative group">
            {/* Left Scroll Arrow */}
            {hasCategoriesOverflow && canScrollCategoriesLeft && (
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                className="hidden sm:flex absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/95 hover:bg-purple-600 text-white border border-white/30 backdrop-blur-md items-center justify-center shadow-xl transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
                aria-label="Previous Category"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* Scrollable Categories Row */}
            <div
              ref={categoriesScrollRef}
              className="flex items-center gap-2.5 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth px-0.5 py-1 sm:py-2.5 touch-pan-x overscroll-x-contain"
            >
              {/* All Products First Card */}
              <Link
                to="/shop"
                className="shrink-0 w-28 sm:w-44 md:w-48 lg:w-52 aspect-[4/3] rounded-xl sm:rounded-2xl lg:rounded-3xl overflow-hidden border sm:border-2 border-purple-500/50 hover:border-purple-400 shadow-sm sm:shadow-[0_0_18px_rgba(147,51,234,0.25)] hover:shadow-[0_0_28px_rgba(168,85,247,0.55)] transition-all duration-300 hover:scale-105 active:scale-95 group/card relative bg-[#0d0524]"
              >
                <img
                  src={allProductsCardImage || "/categories/all-products.png"}
                  alt="All Products"
                  className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                />
              </Link>

              {/* Dynamic categories from Firestore */}
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="shrink-0 w-28 sm:w-44 md:w-48 lg:w-52 aspect-[4/3] rounded-xl sm:rounded-2xl lg:rounded-3xl overflow-hidden border sm:border-2 border-purple-500/50 hover:border-purple-400 shadow-sm sm:shadow-[0_0_18px_rgba(147,51,234,0.25)] hover:shadow-[0_0_28px_rgba(168,85,247,0.55)] transition-all duration-300 hover:scale-105 active:scale-95 group/card relative bg-[#0d0524]"
                >
                  {cat.image ? (
                    <img 
                      src={cat.image} 
                      alt={cat.name} 
                      className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300" 
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-b from-[#1b0a38] via-[#0d0424] to-[#070114] flex flex-col justify-between p-2 sm:p-4 text-center">
                      <div className="flex-1 w-full flex items-center justify-center min-h-0 pt-0.5">
                        <div className="w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl bg-purple-600/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shadow-[0_0_16px_rgba(168,85,247,0.3)] group-hover/card:bg-purple-600 group-hover/card:text-white transition-all duration-300">
                          <CategoryIcon icon={cat.icon} className="w-4 h-4 sm:w-7 sm:h-7" />
                        </div>
                      </div>
                      <div className="w-full pb-0.5">
                        <span className="font-bold text-[10px] sm:text-sm text-slate-100 group-hover/card:text-purple-200 transition-colors block truncate drop-shadow-sm">
                          {cat.name}
                        </span>
                        <div className="relative flex items-center justify-center w-8 sm:w-16 h-0.5 sm:h-1 mx-auto mt-0.5 sm:mt-1.5 group-hover/card:w-20 transition-all duration-300">
                          <span className="absolute inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-purple-500 to-transparent" />
                          <span className="absolute w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-purple-300 shadow-[0_0_6px_rgba(192,132,252,1)]" />
                        </div>
                      </div>
                    </div>
                  )}
                </Link>
              ))}
            </div>

            {/* Right Scroll Arrow */}
            {hasCategoriesOverflow && canScrollCategoriesRight && (
              <button
                type="button"
                onClick={() => scrollCategories('right')}
                className="hidden sm:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/95 hover:bg-purple-600 text-white border border-white/30 backdrop-blur-md items-center justify-center shadow-xl transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
                aria-label="Next Category"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* ================= ORGANIZED ASSET MARKETPLACE SECTIONS ================= */}
      <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">

        {/* Asset Type Switcher Hub (2x2 clean grid on mobile, sleek inline pills on desktop) */}
        <section className="bg-white/95 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-3 sm:p-4 space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-purple-100 text-[#7a00ea] flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  Explore Digital Assets
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveAssetTab(activeAssetTab === 'free' ? 'all' : 'free')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                  activeAssetTab === 'free'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <Gift className="w-3 h-3" />
                <span>Free ({freeProducts.length})</span>
              </button>

              <Link
                to="/shop"
                className="text-[11px] sm:text-xs font-bold text-[#7a00ea] hover:underline inline-flex items-center gap-0.5"
              >
                <span>Shop</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {filterTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeAssetTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveAssetTab(tab.id)}
                  className={`inline-flex items-center justify-between sm:justify-start gap-2 px-3 py-2 sm:px-3.5 rounded-xl text-[11.5px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#7a00ea] to-indigo-600 text-white border-transparent shadow-sm shadow-purple-500/20'
                      : 'bg-slate-50/90 text-slate-700 border-slate-200/90 hover:border-purple-300 hover:bg-purple-50/40'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#7a00ea]'}`} />
                    <span className="sm:hidden truncate">{tab.shortLabel}</span>
                    <span className="hidden sm:inline truncate">{tab.label}</span>
                  </span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200/80'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Loading / Empty / Separated Asset Sections */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : allProducts.length === 0 ? (
          <EmptyState
            title="No digital assets published yet"
            description="Digital design resources, software, and PC games will appear here once published."
            actionLabel="Explore All Products"
            actionHref="/shop"
          />
        ) : visibleSections.length === 0 || visibleSections.every((s) => s.items.length === 0) ? (
          <EmptyState
            title="No items in this section yet"
            description="Switch to All Assets or explore our full digital catalog."
            actionLabel="Show All Assets"
            onActionClick={() => setActiveAssetTab('all')}
          />
        ) : (
          <div className="space-y-10 sm:space-y-14">
            {visibleSections.map((section) => {
              const SectionIcon = section.icon;
              return (
                <section key={section.key} className="space-y-4 sm:space-y-5">
                  <div className="pb-2.5 sm:pb-3 border-b border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs ${section.iconBoxClass}`}>
                          <SectionIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0">
                          <span className={`text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-widest block ${section.badgeTextClass}`}>
                            {section.badge} • {section.items.length} Items
                          </span>
                          <h2 className="text-base sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                            {section.title}
                          </h2>
                        </div>
                      </div>

                      <Link
                        to={section.link}
                        className={`text-[11px] sm:text-sm font-bold inline-flex items-center gap-1 group shrink-0 ${section.linkClass}`}
                      >
                        <span className="sm:hidden">View All</span>
                        <span className="hidden sm:inline">{section.linkLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 pl-11.5 sm:pl-14">{section.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-5">
                    {section.items.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};
