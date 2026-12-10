import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Download, Gift, Palette, Monitor, Gamepad2, Sparkles, Layers } from 'lucide-react';
import { Product } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { LoginRequiredModal } from './LoginRequiredModal';
import { getAssetKindMeta } from '../../utils/productClassify';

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

  const KindIcon =
    assetMeta.kind === 'game'
      ? Gamepad2
      : assetMeta.kind === 'software'
      ? Monitor
      : assetMeta.kind === 'templates'
      ? Layers
      : Palette;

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
                setIsNonStandardRatio(Math.abs(naturalWidth / naturalHeight - 4 / 3) > 0.08);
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
        <div className="flex items-center justify-between gap-1 min-h-[20px]">
          <span className={`inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md border truncate max-w-[66%] ${assetMeta.chipClass}`}>
            <KindIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
            <span className="truncate">{product.categoryName || assetMeta.shortLabel}</span>
          </span>

          {displayFormats.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {displayFormats.slice(0, 1).map((fmt, idx) => (
                <span
                  key={idx}
                  className="sm:hidden text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/70 uppercase"
                >
                  {fmt}
                </span>
              ))}
              {displayFormats.map((fmt, idx) => (
                <span
                  key={idx}
                  className="hidden sm:inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/70 uppercase"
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
        <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-slate-100">
          {!product.isFree ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg sm:text-xl font-black text-[#7a00ea] tracking-tight">
                ৳{product.price}
              </span>
              {product.comparePrice && product.comparePrice > product.price ? (
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 line-through">
                  ৳{product.comparePrice}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-emerald-600">
              <Sparkles className="w-3 h-3" />
              <span>Free Download</span>
            </span>
          )}

          {product.fileSizeText && (
            <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[75px]">
              {product.fileSizeText}
            </span>
          )}
        </div>

        {/* Action Button & Wishlist */}
        <div className="w-full pt-0.5 mt-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 min-w-0 py-2 sm:py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#7a00ea] to-indigo-600 hover:from-[#6800c9] hover:to-indigo-700 text-white font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 transition-all duration-200 shadow-xs hover:shadow-md active:scale-[0.98] cursor-pointer"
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
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95 cursor-pointer ${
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
