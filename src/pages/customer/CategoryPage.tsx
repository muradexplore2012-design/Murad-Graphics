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
    <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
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
