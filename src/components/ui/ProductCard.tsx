import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Download, Gift, Sparkles } from 'lucide-react';
import { Product } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { LoginRequiredModal } from './LoginRequiredModal';
import { getAssetKindMeta, formatCategoryDisplayName, AssetKind } from '../../utils/productClassify';

const KindShapeIcon: React.FC<{ kind: AssetKind; className?: string }> = ({ kind, className = 'w-3 h-3 shrink-0' }) => {
  if (kind === 'game') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M16.5 6H7.5C4.46 6 2 8.46 2 11.5c0 2.75 1.88 5.2 4.35 5.83.95.24 1.94-.18 2.47-1.01L10 14.5h4l1.18 1.82c.53.83 1.52 1.25 2.47 1.01C20.12 16.7 22 14.25 22 11.5 22 8.46 19.54 6 16.5 6zM9 12.25H7.75V13.5h-1.5v-1.25H5v-1.5h1.25V9.5h1.5v1.25H9v1.5zm6.5.25a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2-2a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
      </svg>
    );
  }
  if (kind === 'software') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6l2 2v1H8v-1l2-2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 4v8h16V8H4z" />
      </svg>
    );
  }
  if (kind === 'templates') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 2L2 7l10 5 10-5-10-5zm0 12.5L4.16 10.58 2 11.67 12 16.67l10-5-2.16-1.09L12 14.5zm0 4L4.16 14.58 2 15.67 12 20.67l10-5-2.16-1.09L12 18.5z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.37 2.63a2.12 2.12 0 0 1 3 3L19 8l-3-3 2.37-2.37zM14.5 6.5l3 3-9.8 9.8-3.7.7.7-3.7 9.8-9.8z" />
    </svg>
  );
};

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [isNonStandardRatio, setIsNonStandardRatio] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, isInCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const isFavorited = isInWishlist(product.id);
  const inCart = isInCart(product.id);
  const productLink = `/product/${product.slug || product.id}`;
  const assetMeta = getAssetKindMeta(product);
  const categoryLabel = formatCategoryDisplayName(product.categoryName) || assetMeta.shortLabel;
  const displayFormats = (product.formats || []).slice(0, 2);
  const discountPercent =
    !product.isFree && product.comparePrice && product.comparePrice > product.price
      ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
      : 0;

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.isFree) {
      navigate(productLink);
      return;
    }
    if (!inCart) {
      addToCart(product);
    }
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent('/checkout'));
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 hover:border-purple-400/80 shadow-xs hover:shadow-[0_14px_32px_-10px_rgba(124,58,237,0.2)] transition-all duration-300 flex flex-col justify-between overflow-hidden relative">

      {/* 1. Thumbnail Container (4:3; auto-blurs sides if non-4:3 like 1080x1080) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
        <Link to={productLink} className="block w-full h-full relative">
          {isNonStandardRatio && (
            <img
              src={product.thumbnail || '/logo.png'}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-75 pointer-events-none"
            />
          )}
          <img
            src={product.thumbnail || '/logo.png'}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              if (naturalWidth && naturalHeight) {
                setIsNonStandardRatio(Math.abs(naturalWidth / naturalHeight - 4 / 3) > 0.2);
              }
            }}
            className={`relative z-10 w-full h-full ${isNonStandardRatio ? 'object-contain' : 'object-cover'} object-center group-hover:scale-105 transition-transform duration-500`}
          />
        </Link>

        {/* Top-Left Compact Price / Free Badge */}
        {product.isFree && Boolean(product.showFreeBadge) ? (
          <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 pointer-events-none z-10">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-black bg-[#00c853] text-white shadow-sm uppercase tracking-wider">
              <Gift className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
              <span>FREE</span>
            </span>
          </div>
        ) : !product.isFree ? (
          <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 pointer-events-none z-10 flex items-center gap-1">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[9.5px] sm:text-[11px] font-black bg-[#ef4444] text-white shadow-sm tracking-tight">
              <span>৳{product.price}</span>
            </span>
            {Boolean(product.showDiscountBadge) && discountPercent > 0 && (
              <span className="hidden sm:inline-flex items-center px-1.5 py-1 rounded-lg text-[10px] font-black bg-amber-400 text-slate-950 shadow-sm">
                -{discountPercent}%
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* 2. Content Body */}
      <div className="p-2.5 sm:p-4 flex flex-col text-left flex-1 justify-between gap-2">

        {/* Asset Type / Category Pill & File Format Chips (Below Image - Never blocks thumbnail!) */}
        <div className="flex items-center justify-between gap-1.5 min-h-[20px]">
          <span className={`inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full truncate max-w-[68%] ${assetMeta.slimPillClass}`}>
            <KindShapeIcon kind={assetMeta.kind} className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
            <span className="truncate">{categoryLabel}</span>
          </span>

          {displayFormats.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {displayFormats.slice(0, 1).map((fmt, idx) => (
                <span
                  key={idx}
                  className="sm:hidden text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wide"
                >
                  {fmt}
                </span>
              ))}
              {displayFormats.map((fmt, idx) => (
                <span
                  key={idx}
                  className="hidden sm:inline-block text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wide"
                >
                  {fmt}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Product Title */}
        <Link to={productLink} className="block">
          <h3 className="font-extrabold text-slate-900 text-[13px] sm:text-[15px] leading-snug line-clamp-2 min-h-[36px] sm:min-h-[42px] group-hover:text-[#7a00ea] transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Price / Free Meta Row */}
        <div className="flex items-center justify-between gap-2 pt-2 pb-0.5 border-t border-slate-100">
          {!product.isFree ? (
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-xl sm:text-[22px] font-black text-[#7a00ea] tracking-tight leading-none">
                ৳{product.price}
              </span>
              {product.comparePrice && product.comparePrice > product.price ? (
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 line-through">
                  ৳{product.comparePrice}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-black text-emerald-600 leading-none">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Free</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] sm:text-[11px] font-bold shrink-0">
            <svg viewBox="0 0 24 24" className="w-3 h-3 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
            </svg>
            <span className="sm:hidden">{product.fileSizeText || 'Instant'}</span>
            <span className="hidden sm:inline">
              {product.fileSizeText ? `${product.fileSizeText} • Instant` : 'Instant Access'}
            </span>
          </span>
        </div>

        {/* Action Button & Wishlist */}
        <div className="w-full pt-0.5 mt-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 min-w-0 py-2.5 sm:py-3 px-3 rounded-xl bg-gradient-to-r from-[#7a00ea] to-indigo-600 hover:from-[#6800c9] hover:to-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all duration-200 shadow-xs hover:shadow-md active:scale-[0.98] cursor-pointer"
          >
            {product.isFree ? (
              <>
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3] shrink-0" />
                <span className="truncate">Get Free</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.3] shrink-0" />
                <span className="truncate">Buy Now</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!user) {
                setShowAuthModal(true);
                return;
              }
              toggleWishlist(product);
            }}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95 cursor-pointer ${
              isFavorited
                ? 'text-[#7a00ea] border-purple-300 bg-purple-50'
                : 'border-slate-200 bg-white text-slate-500 hover:text-[#7a00ea] hover:border-purple-200 hover:bg-purple-50/50'
            }`}
            title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-label="Wishlist"
          >
            <Heart
              className={`w-4 h-4 stroke-[2.2] transition-colors ${
                isFavorited ? 'fill-[#7a00ea] text-[#7a00ea]' : ''
              }`}
            />
          </button>
        </div>

      </div>

      <LoginRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        type="wishlist"
      />

    </div>
  );
};
