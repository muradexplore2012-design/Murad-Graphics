import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Sparkles, 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  Palette,
  Monitor,
  Gamepad2,
  Gift,
  LayoutGrid,
  Search
} from 'lucide-react';
import { 
  getProducts, 
  compareProductsWithPinned,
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
import { getProductAssetKind, formatCategoryDisplayName } from '../../utils/productClassify';

export const HomePage: React.FC = () => {
  useSEO({
    title: 'Pixzen BD | Graphic Resources, Software & Game - Free Download',
    description: 'Download free games, graphic design templates, PC software, Adobe Illustrator files, mockups, vectors, and digital assets at Pixzen BD.',
    keywords: 'vyrqonix, Free Game Download, Free Design, PC Software, Free Software Download, Adobe Illustrator, Graphic Resources, Game Download, Templates, Bangladesh',
    canonical: '/'
  });
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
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

  const [heroText, setHeroText] = useState(() => {
    try {
      const saved = localStorage.getItem('mg_site_settings_cache');
      if (saved) {
        const s = JSON.parse(saved);
        return {
          prefix: s.heroTitlePrefix || "Bangladesh's Premier",
          highlight: s.heroTitleHighlight || 'Digital Asset Marketplace',
          subtitle:
            s.heroSubtitle ||
            'Download high-quality graphics, editable AI, PSD & EPS templates, PNG packs, and Photoshop brushes with instant access.',
        };
      }
    } catch {}
    return {
      prefix: "Bangladesh's Premier",
      highlight: 'Digital Asset Marketplace',
      subtitle:
        'Download high-quality graphics, editable AI, PSD & EPS templates, PNG packs, and Photoshop brushes with instant access.',
    };
  });
  const [loading, setLoading] = useState<boolean>(true);

  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  // Hero Slider State (smooth fade & slide)
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeAssetTab, setActiveAssetTab] = useState<'all' | 'featured' | 'templates' | 'free'>('all');
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const assetContainerRef = useRef<HTMLDivElement>(null);
  const assetTrackRef = useRef<HTMLDivElement>(null);
  const [assetTravelX, setAssetTravelX] = useState<number>(0);
  const [canScrollCategoriesLeft, setCanScrollCategoriesLeft] = useState(false);
  const [canScrollCategoriesRight, setCanScrollCategoriesRight] = useState(false);
  const [hasCategoriesOverflow, setHasCategoriesOverflow] = useState(false);

  useEffect(() => {
    const handleSettingsUpdate = (e: any) => {
      if (e.detail?.allProductsImage) {
        setAllProductsCardImage(e.detail.allProductsImage);
      }
      if (e.detail) {
        setHeroText({
          prefix: e.detail.heroTitlePrefix || "Bangladesh's Premier",
          highlight: e.detail.heroTitleHighlight || 'Digital Asset Marketplace',
          subtitle:
            e.detail.heroSubtitle ||
            'Download high-quality graphics, editable AI, PSD & EPS templates, PNG packs, and Photoshop brushes with instant access.',
        });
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

    // 3. Fetch fresh products and categories catalog (newest uploads always first)
    const fetchCatalog = async (forceRefresh = true) => {
      try {
        const [activeProducts, cats, siteSet] = await Promise.all([
          getProducts({ onlyActive: true, forceRefresh }),
          getCategories(true),
          getSiteSettings().catch(() => null)
        ]);

        if (!isMounted) return;

        if (siteSet?.allProductsImage) {
          setAllProductsCardImage(siteSet.allProductsImage);
        }
        if (siteSet) {
          setHeroText({
            prefix: siteSet.heroTitlePrefix || "Bangladesh's Premier",
            highlight: siteSet.heroTitleHighlight || 'Digital Asset Marketplace',
            subtitle:
              siteSet.heroSubtitle ||
              'Download high-quality graphics, editable AI, PSD & EPS templates, PNG packs, and Photoshop brushes with instant access.',
          });
        }

        // Put pinned products first, then newly uploaded products at the top of the homepage
        const sortedProducts = [...activeProducts].sort(compareProductsWithPinned);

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

    fetchCatalog(true);

    // 4. Live sync when banners or products are updated from admin panel
    const handleBannersSync = () => {
      loadBannersImmediate(true);
    };
    const handleProductsSync = () => {
      fetchCatalog(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchCatalog(true);
      }
    };
    window.addEventListener('mg_banners_updated', handleBannersSync);
    window.addEventListener('mg_products_updated', handleProductsSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'mg_banners_last_updated' || e.key?.startsWith('mg_cache_home_')) {
        loadBannersImmediate(true);
      }
      if (e.key === 'mg_cache_home_products' && e.newValue) {
        try {
          const updated = JSON.parse(e.newValue) as Product[];
          if (Array.isArray(updated)) {
            setAllProducts(updated);
          }
        } catch {}
      }
      if (e.key === 'mg_products_last_updated' || e.key === 'mg_cache_home_products') {
        fetchCatalog(true);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => { 
      isMounted = false; 
      window.removeEventListener('mg_banners_updated', handleBannersSync);
      window.removeEventListener('mg_products_updated', handleProductsSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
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

  useEffect(() => {
    const updateAssetTravel = () => {
      const container = assetContainerRef.current;
      const track = assetTrackRef.current;
      if (!container || !track) return;
      setAssetTravelX(container.clientWidth - track.scrollWidth);
    };

    updateAssetTravel();
    const raf = requestAnimationFrame(updateAssetTravel);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateAssetTravel) : null;
    if (ro) {
      if (assetContainerRef.current) ro.observe(assetContainerRef.current);
      if (assetTrackRef.current) ro.observe(assetTrackRef.current);
    }
    window.addEventListener('resize', updateAssetTravel);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateAssetTravel);
    };
  }, [allProducts.length]);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesScrollRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      categoriesScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkCategoryScroll, 350);
    }
  };

  const {
    allDesignAssets,
    featuredDesignAssets,
    pureDesignResources,
    templateAssets,
    paidDesignAssets,
    freeDesignAssets,
    softwareAssets,
    gameAssets,
  } = useMemo(() => {
    const allDesign: Product[] = [];
    const pureDesign: Product[] = [];
    const templates: Product[] = [];
    const paidDesign: Product[] = [];
    const freeDesign: Product[] = [];
    const softwareList: Product[] = [];
    const gameList: Product[] = [];

    allProducts.forEach((p) => {
      const kind = getProductAssetKind(p);
      if (kind === 'game') {
        gameList.push(p);
        return;
      }
      if (kind === 'software') {
        softwareList.push(p);
        return;
      }

      allDesign.push(p);
      if (p.isFree) freeDesign.push(p);
      else paidDesign.push(p);

      if (kind === 'templates') templates.push(p);
      else pureDesign.push(p);
    });

    const featured = allDesign.filter((p) => p.isPinned || p.isFeatured);
    const featuredList = featured.length > 0 ? featured : allDesign.slice(0, 4);

    return {
      allDesignAssets: allDesign,
      featuredDesignAssets: featuredList,
      pureDesignResources: pureDesign,
      templateAssets: templates,
      paidDesignAssets: paidDesign,
      freeDesignAssets: freeDesign,
      softwareAssets: softwareList,
      gameAssets: gameList,
    };
  }, [allProducts]);

  const assetSections = useMemo(
    () => [
      {
        key: 'trending' as const,
        title: 'Trending Now',
        iconBoxClass: 'bg-gradient-to-br from-[#7a00ea] to-indigo-600 text-white shadow-sm shadow-purple-500/25',
        linkClass: 'text-[#7a00ea] hover:text-[#5b00b8]',
        link: '/shop',
        items: allProducts.filter((p) => p.isTrending),
        maxItems: 4,
      },
      {
        key: 'poster' as const,
        title: 'Poster & Banner Design',
        iconBoxClass: 'bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-sm shadow-pink-500/25',
        linkClass: 'text-pink-600 hover:text-pink-700',
        link: '/shop?search=Poster',
        items: paidDesignAssets.filter((p) => {
          if (p.subCategory === 'পোস্টার' || p.subCategory === 'ব্যানার' || p.productType === 'poster' || p.productType === 'banner') return true;
          if (p.subCategory === 'ক্যালেন্ডার' || p.productType === 'calendar') return false;
          const t = `${p.name} ${(p.tags || []).join(' ')}`.toLowerCase();
          return t.includes('poster') || t.includes('পোস্টার') || t.includes('banner') || t.includes('ব্যানার');
        }),
        maxItems: 100,
      },
      {
        key: 'latest' as const,
        title: 'Latest Arrivals',
        iconBoxClass: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/25',
        linkClass: 'text-amber-600 hover:text-amber-700',
        link: '/shop',
        items: allProducts.filter((p) => p.isLatestArrival),
        maxItems: 4,
      },
      ...['বইয়ের মলাট', 'সার্টিফিকেট', 'আইডি কার্ড', 'দাওয়াত কার্ড', 'লিফলেট', 'লোগো ডিজাইন', 'মগ ডিজাইন', 'প্যাড', 'টাইপোগ্রাফি', 'ভেক্টর ইলিমেন্টস', 'ভিজিটিং কার্ড']
        .map((sub) => ({
          key: `sub_${sub}` as any,
          title: sub,
          iconBoxClass: 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-sm shadow-purple-500/25',
          linkClass: 'text-[#7a00ea] hover:text-[#5b00b8]',
          link: `/shop?search=${encodeURIComponent(sub)}`,
          items: allProducts.filter((p) => p.subCategory === sub),
          maxItems: 4,
        }))
        .filter((s) => s.items.length > 0),
      {
        key: 'free' as const,
        title: 'Free Design Resources',
        iconBoxClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25',
        linkClass: 'text-emerald-600 hover:text-emerald-700',
        link: '/shop?type=free',
        items: freeDesignAssets,
        maxItems: 8,
      },
      {
        key: 'software' as const,
        title: 'Software & Tools',
        iconBoxClass: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25',
        linkClass: 'text-sky-600 hover:text-sky-700',
        link: '/shop?productType=software',
        items: softwareAssets,
        maxItems: 8,
      },
      {
        key: 'game' as const,
        title: 'PC Games',
        iconBoxClass: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25',
        linkClass: 'text-indigo-600 hover:text-indigo-700',
        link: '/shop?productType=game',
        items: gameAssets,
        maxItems: 8,
      },
    ],
    [paidDesignAssets, freeDesignAssets, softwareAssets, gameAssets]
  );

  const visibleSections = assetSections.filter((s) => s.items.length > 0);

  const filterTabs = [
    { id: 'all' as const, label: 'All Design Assets', count: allDesignAssets.length, icon: LayoutGrid },
    { id: 'featured' as const, label: 'Featured Picks', count: featuredDesignAssets.length, icon: Sparkles },
    ...(templateAssets.length > 0
      ? [{ id: 'templates' as const, label: 'Templates & Brushes', count: templateAssets.length, icon: Layers }]
      : []),
    { id: 'free' as const, label: 'Free Resources', count: freeDesignAssets.length, icon: Gift },
  ];

  return (
    <div className="space-y-8 sm:space-y-12 pb-16 sm:pb-20">
      
      {/* ================= HERO SECTION (PIXELBAZAAR-STYLE CENTERED SEARCH HERO) ================= */}
      <section className="relative overflow-hidden bg-white border-b border-slate-100 py-12 sm:py-16 lg:py-20">
        {/* Subtle 40x40px light-slate grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgb(241 245 249) 1px, transparent 1px), linear-gradient(to bottom, rgb(241 245 249) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Soft blurred pastel radial blobs in Pixzen BD brand colors */}
        <div className="pointer-events-none absolute -top-24 right-1/4 w-72 h-72 rounded-full bg-purple-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-cyan-100/60 blur-3xl" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {heroText.prefix}{' '}
            <span className="bg-gradient-to-r from-[#7a00ea] via-purple-600 to-cyan-500 bg-clip-text text-transparent">
              {heroText.highlight}
            </span>
          </h1>

          <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {heroText.subtitle}
          </p>

          {/* Centered Pill Search Bar */}
          <form onSubmit={handleHeroSearch} className="mt-6 sm:mt-8 max-w-lg mx-auto">
            <div className="relative flex items-center bg-white rounded-full shadow-xl shadow-slate-200/70 border border-slate-200/90 p-1.5 focus-within:border-[#7a00ea]/50 focus-within:ring-4 focus-within:ring-purple-500/10 transition-all">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search for templates, brushes, or graphics..."
                className="w-full bg-transparent pl-4 pr-3 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7a00ea] to-indigo-600 hover:from-[#6600c4] hover:to-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 shrink-0"
              >
                <Search className="w-4 h-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
          </form>

          {/* Popular Searches */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-500">
            <span className="font-medium text-slate-400">Popular:</span>
            {[
              { label: 'Calendar', query: 'Calendar' },
              { label: 'Poster', query: 'Poster' },
              { label: 'Software', query: 'Software' },
            ].map((item) => (
              <Link
                key={item.label}
                to={`/shop?search=${encodeURIComponent(item.query)}`}
                className="text-slate-600 hover:text-[#7a00ea] underline decoration-dotted underline-offset-4 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Two Centered Pill CTA Buttons */}
          <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/shop?type=free"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95"
            >
              <Gift className="w-4 h-4 text-[#7a00ea]" />
              <span>Free Downloads</span>
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7a00ea] to-indigo-600 hover:from-[#6600c4] hover:to-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-purple-500/20 transition-all active:scale-95"
            >
              <span>Explore Resources</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= CATEGORIES SECTION (CLEAN MINIMAL PILL STRIP) ================= */}
      {categories.length > 0 && (
        <section className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#7a00ea]" /> Browse Categories
            </h2>
            <Link to="/shop" className="text-xs font-semibold text-[#7a00ea] hover:text-purple-700 flex items-center gap-1 group">
              View All <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="relative group">
            {/* Left Scroll Arrow */}
            {hasCategoriesOverflow && canScrollCategoriesLeft && (
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                className="hidden sm:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white hover:bg-purple-50 text-slate-700 border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer"
                aria-label="Previous Category"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            {/* Clean Minimal Category Chips */}
            <div
              ref={categoriesScrollRef}
              className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar scroll-smooth py-1 touch-pan-x overscroll-x-contain"
            >
              <Link
                to="/shop"
                className="shrink-0 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white hover:bg-purple-50/70 border border-slate-200/90 hover:border-[#7a00ea]/40 text-slate-800 hover:text-[#7a00ea] shadow-xs hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200 active:scale-95"
              >
                <span className="w-7 h-7 rounded-xl bg-purple-100/80 text-[#7a00ea] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-bold whitespace-nowrap">All Products</span>
              </Link>

              {categories.map((cat) => {
                const lower = `${cat.name} ${cat.slug}`.toLowerCase();
                const isDesign = lower.includes('design') || lower.includes('desing') || lower.includes('graphic');
                const isSoftware = lower.includes('softw') || lower.includes('tool') || lower.includes('app');
                const isPng = lower.includes('png') || lower.includes('pack');
                const isGame = lower.includes('game');

                const badgeClass = isDesign
                  ? 'bg-pink-50 text-pink-600'
                  : isSoftware
                  ? 'bg-blue-50 text-blue-600'
                  : isPng
                  ? 'bg-emerald-50 text-emerald-600'
                  : isGame
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-slate-100 text-slate-600';

                return (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    className="shrink-0 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white hover:bg-purple-50/60 border border-slate-200/90 hover:border-[#7a00ea]/40 text-slate-800 hover:text-[#7a00ea] shadow-xs hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200 active:scale-95"
                  >
                    <span className={`w-7 h-7 rounded-xl ${badgeClass} flex items-center justify-center shrink-0`}>
                      {isDesign ? (
                        <Palette className="w-4 h-4" />
                      ) : isSoftware ? (
                        <Monitor className="w-4 h-4" />
                      ) : isPng ? (
                        <Sparkles className="w-4 h-4" />
                      ) : isGame ? (
                        <Gamepad2 className="w-4 h-4" />
                      ) : (
                        <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-xs sm:text-sm font-bold whitespace-nowrap">{formatCategoryDisplayName(cat.name)}</span>
                  </Link>
                );
              })}
            </div>

            {/* Right Scroll Arrow */}
            {hasCategoriesOverflow && canScrollCategoriesRight && (
              <button
                type="button"
                onClick={() => scrollCategories('right')}
                className="hidden sm:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white hover:bg-purple-50 text-slate-700 border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer"
                aria-label="Next Category"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* ================= ORGANIZED ASSET MARKETPLACE SECTIONS ================= */}
      <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">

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
          <div className="space-y-12 sm:space-y-16 section-glow-divider overflow-hidden">
            {visibleSections.map((section) => (
              <React.Fragment key={section.key}>
                {section.key === 'latest' && (
                  <div className="space-y-4 sm:space-y-5 pt-2">
                    {/* 3 Feature Cards */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-5">
                      <div className="bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs space-y-1.5 sm:space-y-2">
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </div>
                        <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">তাৎক্ষণিক ডাউনলোড</h3>
                        <p className="text-[10px] sm:text-xs text-slate-500 leading-snug sm:leading-relaxed">
                          কোনো অ্যাড বা অপেক্ষা ছাড়াই সরাসরি হাই-স্পিড প্রিমিয়াম ফাইল ডাউনলোড।
                        </p>
                      </div>

                      <div className="bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs space-y-1.5 sm:space-y-2">
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-purple-50 text-[#7a00ea] flex items-center justify-center">
                          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </div>
                        <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">ডেইলি ও স্ট্যাটিক লিমিট</h3>
                        <p className="text-[10px] sm:text-xs text-slate-500 leading-snug sm:leading-relaxed">
                          প্রয়োজন অনুযায়ী ফ্রি ও প্রিমিয়াম ফাইল ডাউনলোড এবং আনলিমিটেড অ্যাক্সেস সুবিধা।
                        </p>
                      </div>

                      <div className="bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs space-y-1.5 sm:space-y-2">
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </div>
                        <h3 className="text-[11px] sm:text-sm font-bold text-slate-900 leading-tight">প্রতিদিন নতুন রিসোর্স</h3>
                        <p className="text-[10px] sm:text-xs text-slate-500 leading-snug sm:leading-relaxed">
                          প্রতিদিন যুক্ত হওয়া নতুন প্রিমিয়াম টেমপ্লেট, ফন্ট ও গ্রাফিক্স অ্যাসেট।
                        </p>
                      </div>
                    </div>

                    {/* 100% Secure bKash & Nagad Payment Card */}
                    <div className="bg-white rounded-3xl border border-emerald-200/80 shadow-xs p-5 sm:p-7">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                        <div className="lg:col-span-8 space-y-3">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                            পেমেন্ট করলেই ডাউনলোড আনলক
                          </span>
                          <h3 className="text-base sm:text-xl font-extrabold text-slate-900">
                            bKash ও Nagad-এর মাধ্যমে ১০০% নিরাপদ ও ভেরিফাইড পেমেন্ট
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            আমাদের পেমেন্ট সিস্টেম সম্পূর্ণ নিরাপদ ও ভেরিফাইড। পেমেন্ট সম্পন্ন হওয়ার সাথে সাথেই আপনার প্রিমিয়াম ফাইল ডাউনলোড আনলক হয়ে যাবে।
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[11px] font-semibold text-emerald-700">
                              ✓ ২৫৬-বিট SSL এনক্রিপ্টেড
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[11px] font-semibold text-emerald-700">
                              ✓ পিন ও ওটিপি ১০০% নিরাপদ
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/70 text-[11px] font-semibold text-amber-700">
                              ⚡ তাৎক্ষণিক অ্যাক্টিভেশন
                            </span>
                          </div>
                        </div>

                        <div className="lg:col-span-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 p-4 space-y-3">
                          <div className="text-xs font-bold text-slate-700">সাপোর্টেড পেমেন্ট মাধ্যমসমূহ</div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="flex items-center justify-center py-2 px-3 rounded-xl bg-white border border-pink-200 shadow-2xs">
                              <img
                                src="/images/bkash-logo.svg"
                                alt="bKash"
                                className="h-7 sm:h-8 w-auto object-contain"
                                loading="lazy"
                              />
                            </div>
                            <div className="flex items-center justify-center py-2 px-3 rounded-xl bg-white border border-orange-200 shadow-2xs">
                              <img
                                src="/images/nagad-logo.svg"
                                alt="Nagad"
                                className="h-7 sm:h-8 w-auto object-contain"
                                loading="lazy"
                              />
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-500 text-center">
                            মোবাইল ব্যাংকিং ও ওয়ালেট সাপোর্টেড
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              <section className="space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${section.iconBoxClass}`}>
                      {section.key === 'poster' || section.key === 'calendar' || section.key === 'banner' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true">
                          <path d="M5 16L3 7l5.5 4L12 4l3.5 7L21 7l-2 9H5zm0 2h14v2H5v-2z" />
                        </svg>
                      ) : section.key === 'free' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true">
                          <path d="M20 7h-2.18A3 3 0 0 0 12 4.35 3 3 0 0 0 6.18 7H4a2 2 0 0 0-2 2v3h9V7h2v5h9V9a2 2 0 0 0-2-2zM9 7a1 1 0 1 1 1-1 1 1 0 0 1-1 1zm6 0a1 1 0 1 1 1-1 1 1 0 0 1-1 1zM3 14v5a2 2 0 0 0 2 2h6v-7H3zm10 0v7h6a2 2 0 0 0 2-2v-5h-8z" />
                        </svg>
                      ) : section.key === 'software' ? (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true">
                          <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6l2 2v1H8v-1l2-2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 4v8h16V8H4z" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true">
                          <path d="M16.5 6H7.5C4.46 6 2 8.46 2 11.5c0 2.75 1.88 5.2 4.35 5.83.95.24 1.94-.18 2.47-1.01L10 14.5h4l1.18 1.82c.53.83 1.52 1.25 2.47 1.01C20.12 16.7 22 14.25 22 11.5 22 8.46 19.54 6 16.5 6zM9 12.25H7.75V13.5h-1.5v-1.25H5v-1.5h1.25V9.5h1.5v1.25H9v1.5zm6.5.25a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2-2a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
                        </svg>
                      )}
                    </div>
                    <h2 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                      {section.title}
                    </h2>
                  </div>

                  <Link
                    to={section.link}
                    className={`text-xs sm:text-sm font-bold inline-flex items-center gap-1 group shrink-0 ${section.linkClass}`}
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5">
                  {(activeAssetTab === 'all' ? section.items.slice(0, section.maxItems ?? 4) : section.items).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
              </React.Fragment>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};
