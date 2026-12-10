import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProducts, getCategories, compareProductsWithPinned } from '../../services/api';
import { Product, Category } from '../../types';
import { ProductCard } from '../../components/ui/ProductCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProductCardSkeleton } from '../../components/ui/Skeletons';
import { Layers, ArrowRight, Sparkles, ChevronRight } from 'lucide-react';
import { CategoryIcon } from '../../components/ui/CategoryIcon';
import { useSEO } from '../../hooks/useSEO';
import { formatCategoryDisplayName } from '../../utils/productClassify';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price_asc' | 'price_desc'>('newest');

  useSEO({
    title: currentCategory ? `${currentCategory.name} - Free Downloads & Templates` : 'Category',
    description:
      currentCategory?.description ||
      `Explore and download all ${currentCategory?.name || 'digital'} items, templates, software, and resources at Pixzen BD.`,
    keywords: currentCategory
      ? `${currentCategory.name}, ${currentCategory.name} download, free ${currentCategory.name}, Pixzen BD`
      : undefined,
    canonical: slug ? `/category/${slug}` : undefined
  });

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setPriceFilter('all');
      setSortBy('newest');
      try {
        const categories = await getCategories(true);
        const allCats = categories.length > 0 ? categories : await getCategories(false);
        setAllCategories(allCats);

        const matched = allCats.find((c) => c.slug === slug || c.id === slug);
        setCurrentCategory(matched || null);

        if (matched) {
          const prods = await getProducts({ categoryId: matched.id });
          setProducts(prods);
        } else {
          setProducts([]);
        }
      } catch (err) {
        console.error('Error loading category:', err);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchData();
    }
  }, [slug]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (priceFilter === 'free') return p.isFree;
        if (priceFilter === 'paid') return !p.isFree;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'popular') return (b.downloadCount || 0) - (a.downloadCount || 0);
        return compareProductsWithPinned(a, b);
      });
  }, [products, priceFilter, sortBy]);

  const freeCount = useMemo(() => products.filter((p) => p.isFree).length, [products]);
  const paidCount = useMemo(() => products.filter((p) => !p.isFree).length, [products]);

  if (loading) {
    return (
      <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
        <div className="h-32 sm:h-40 bg-slate-100 border border-slate-200/80 rounded-2xl sm:rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!currentCategory) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20">
        <EmptyState
          icon={<Layers className="w-8 h-8 text-[#7a00ea]" />}
          title="Category Not Found"
          description={`We couldn't find a category matching "${slug}".`}
          actionLabel="Return to Shop"
          actionHref="/shop"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* ================= MODERN CATEGORY SHOWCASE HEADER ================= */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-white via-purple-50/60 to-indigo-50/70 border border-purple-200/75 shadow-sm p-4 sm:p-7">
        {/* Soft Ambient Decorative Glows */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-purple-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full bg-indigo-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Category Artwork / Icon + Title + Breadcrumb */}
          <div className="flex items-start sm:items-center gap-4 sm:gap-6 min-w-0">
            {currentCategory.image ? (
              <div className="shrink-0 w-24 sm:w-32 md:w-36 aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden border-2 border-purple-200/90 shadow-md bg-[#0d0524]">
                <img
                  src={currentCategory.image}
                  alt={currentCategory.name}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="shrink-0 w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#7a00ea] to-indigo-600 text-white shadow-lg shadow-purple-600/20 flex items-center justify-center">
                <CategoryIcon icon={currentCategory.icon} className="w-7 h-7 sm:w-9 sm:h-9" />
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              {/* Top Breadcrumb & Collection Pill */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100/90 text-[#7a00ea] font-extrabold text-[10px] uppercase tracking-wider border border-purple-200/70">
                  <Sparkles className="w-3 h-3" />
                  <span>Collection</span>
                </span>
                <nav className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Link to="/" className="hover:text-[#7a00ea] transition-colors">
                    Home
                  </Link>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <Link to="/shop" className="hover:text-[#7a00ea] transition-colors">
                    Shop
                  </Link>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="text-slate-800 truncate max-w-[200px]">{formatCategoryDisplayName(currentCategory.name)}</span>
                </nav>
              </div>

              <h1 className="text-xl sm:text-3xl lg:text-[32px] font-black text-slate-900 tracking-tight leading-tight break-words">
                {formatCategoryDisplayName(currentCategory.name)}
              </h1>

              {currentCategory.description && (
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-2xl line-clamp-2">
                  {currentCategory.description}
                </p>
              )}

              {/* Quick Stats Badges */}
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200/80 text-[11px] font-bold text-slate-700 shadow-2xs">
                  <Layers className="w-3.5 h-3.5 text-[#7a00ea]" />
                  <span>
                    {products.length} {products.length === 1 ? 'Product' : 'Products'}
                  </span>
                </span>
                {freeCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-emerald-700">
                    {freeCount} Free
                  </span>
                )}
                {paidCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200/80 text-[11px] font-bold text-[#7a00ea]">
                    {paidCount} Premium
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Browse All CTA */}
          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t border-purple-100/80 lg:border-t-0">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-purple-50 text-slate-800 hover:text-[#7a00ea] border border-slate-200 hover:border-purple-300 font-bold text-xs shadow-2xs transition-all active:scale-95 group"
            >
              <span>Browse All Shop</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ================= CATEGORY SWITCHER + FILTER & SORT BAR ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        {/* Scrollable Category Switcher Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          <Link
            to="/shop"
            className="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white text-slate-600 border border-slate-200 hover:border-purple-300 hover:text-[#7a00ea] transition-all"
          >
            All Products
          </Link>
          {allCategories.map((cat) => {
            const isActive = cat.id === currentCategory.id;
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                  isActive
                    ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-sm shadow-purple-600/20'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-purple-300 hover:text-[#7a00ea]'
                }`}
              >
                {formatCategoryDisplayName(cat.name)}
              </Link>
            );
          })}
        </div>

        {/* Right: Quick Price Filter + Sort */}
        {products.length > 0 && (
          <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
            <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'free', label: 'Free' },
                  { id: 'paid', label: 'Paid' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPriceFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    priceFilter === tab.id
                      ? 'bg-white text-[#7a00ea] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort category products"
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-2xs cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        )}
      </div>

      {/* ================= CATEGORY PRODUCT CATALOG ================= */}
      <div>
        {filteredProducts.length === 0 ? (
          <EmptyState
            title={
              products.length === 0
                ? 'No products in this category yet'
                : 'No matching products found'
            }
            description={
              products.length === 0
                ? `No digital resources have been published under ${currentCategory.name} yet.`
                : 'Try switching the Free / Paid filter above to view all available items.'
            }
            actionLabel={products.length === 0 ? 'Browse other categories' : 'Show All in Category'}
            actionHref={products.length === 0 ? '/shop' : undefined}
            onActionClick={products.length > 0 ? () => setPriceFilter('all') : undefined}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
