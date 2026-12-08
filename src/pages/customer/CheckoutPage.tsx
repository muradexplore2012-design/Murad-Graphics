import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Lock,
  Copy,
  Check,
  User,
  Phone,
  Mail,
  Sparkles,
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { createOrder, getSiteSettings, DEFAULT_SITE_SETTINGS } from '../../services/api';
import confetti from 'canvas-confetti';

export const CheckoutPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { cart, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=' + encodeURIComponent('/checkout'), { replace: true });
    }
  }, [authLoading, user, navigate]);

  const stateCouponDiscount = location.state?.couponDiscount || 0;
  const stateCouponCode = location.state?.couponCode || '';

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [paymentNumbers, setPaymentNumbers] = useState({
    bKash: DEFAULT_SITE_SETTINGS.bkashNumber || '01777511464',
    Nagad: DEFAULT_SITE_SETTINGS.nagadNumber || '01713763011',
  });
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showMobileItems, setShowMobileItems] = useState(false);

  useEffect(() => {
    if (!customerName && user?.displayName) {
      setCustomerName(user.displayName);
    }
  }, [user?.displayName]);

  useEffect(() => {
    const applySettings = (s: { bkashNumber?: string; nagadNumber?: string }) => {
      setPaymentNumbers({
        bKash: s.bkashNumber?.trim() || '01777511464',
        Nagad: s.nagadNumber?.trim() || '01713763011',
      });
    };

    getSiteSettings().then(applySettings).catch(() => {});
    getSiteSettings(true).then(applySettings).catch(() => {});

    const handleLiveUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) applySettings(detail);
    };
    window.addEventListener('mg_site_settings_updated', handleLiveUpdate);
    return () => window.removeEventListener('mg_site_settings_updated', handleLiveUpdate);
  }, []);

  const activePaymentNumber = paymentNumbers[paymentMethod];

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(activePaymentNumber);
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {}
  };

  const subtotal = totalPrice;
  const discount = Math.min(stateCouponDiscount, subtotal);
  const finalTotal = Math.max(0, subtotal - discount);
  const isFreeCheckout = finalTotal === 0;
  const isBkash = paymentMethod === 'bKash';

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!user) {
      navigate('/login?redirect=/checkout');
      return;
    }

    if (cart.length === 0) {
      navigate('/shop');
      return;
    }

    const cleanName = customerName.trim();
    if (cleanName.length < 2) {
      setErrorMessage('দয়া করে আপনার সঠিক পূর্ণ নাম লিখুন।');
      return;
    }

    // Validate Bangladesh 11-digit mobile number (013-019XXXXXXXX)
    const normalizedPhone = customerPhone.replace(/[\s-]/g, '').replace(/^\+?88/, '');
    if (!/^01[3-9]\d{8}$/.test(normalizedPhone)) {
      setErrorMessage('সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }

    const cleanTrx = transactionId.trim().toUpperCase();
    if (!isFreeCheckout) {
      if (!cleanTrx) {
        setErrorMessage('পেমেন্ট করার পর সঠিক Transaction ID (TrxID) লিখুন।');
        return;
      }
      if (!/^[A-Z0-9]{8,20}$/.test(cleanTrx) || /^([A-Z0-9])\1+$/.test(cleanTrx)) {
        setErrorMessage('সঠিক Transaction ID (TrxID) দিন (কমপক্ষে ৮ অক্ষরের শুধু ইংরেজি অক্ষর ও সংখ্যা, যেমন: BL92KJ78X)।');
        return;
      }
    }

    setSubmitting(true);
    try {
      const orderItems = cart.map((p) => ({
        productId: p.id,
        name: p.name,
        slug: p.slug,
        thumbnail: p.thumbnail,
        price: p.price,
        isFree: p.isFree,
        formats: p.formats || [],
        deliveryMethod: p.deliveryMethod,
        zipPassword: p.zipPassword || ''
      }));

      const newOrder = await createOrder({
        userId: user.uid,
        userEmail: user.email || '',
        customerName: cleanName || user.displayName || 'Customer',
        customerPhone: normalizedPhone,
        items: orderItems,
        subtotal,
        discount,
        total: finalTotal,
        currency: 'BDT',
        paymentStatus: isFreeCheckout ? 'verified' : 'pending',
        paymentMethod: isFreeCheckout ? 'free_checkout' : paymentMethod,
        transactionId: isFreeCheckout ? 'FREE-GRANT' : cleanTrx
      });

      clearCart();
      try {
        localStorage.removeItem(`mg_user_orders_${user.uid}`);
        localStorage.removeItem(`mg_user_entitlements_${user.uid}`);
        localStorage.removeItem(`mg_cache_entitlements_${user.uid}`);
        sessionStorage.removeItem(`mg_cache_entitlements_${user.uid}`);

        const delKey = `mg_deleted_product_ids_${user.uid}`;
        const rawDel = localStorage.getItem(delKey);
        if (rawDel) {
          const orderedIds = new Set(orderItems.map((i) => i.productId));
          const parsedDel = JSON.parse(rawDel);
          if (Array.isArray(parsedDel)) {
            localStorage.setItem(delKey, JSON.stringify(parsedDel.filter((id) => !orderedIds.has(id))));
          }
        }
      } catch {}
      if (isFreeCheckout) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
      navigate(`/account/orders/${newOrder.id}`, { state: { justPlaced: true } });
    } catch (err: any) {
      console.error("Order placement error:", err);
      setErrorMessage(err.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-10 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-50 text-[#7a00ea] flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Your cart is empty</h2>
          <p className="text-slate-500 text-sm">Add digital items to your cart before proceeding to checkout.</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 mt-2 px-6 py-3 bg-gradient-to-r from-[#7a00ea] to-blue-600 text-white rounded-2xl font-bold text-xs shadow-md hover:opacity-95 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Explore Shop</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-slate-50/70 to-white">
      <div className="max-w-7xl xl:max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-10 space-y-5 sm:space-y-7">

        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-slate-200/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#7a00ea] to-blue-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20 shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight truncate">Digital Checkout</h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                  <Lock className="w-3 h-3" /> Secure
                </span>
              </div>
              <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5 truncate">
                Instant digital delivery to your account library
              </p>
            </div>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#7a00ea] bg-white px-3 py-2 sm:px-3.5 rounded-xl border border-slate-200 shadow-2xs transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Shop</span>
            <span className="sm:hidden">Shop</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">

          {/* Mobile Expandable Order Summary Banner */}
          <div className="lg:hidden col-span-1 bg-white border border-purple-200/80 rounded-2xl shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMobileItems((v) => !v)}
              className="w-full bg-gradient-to-r from-[#7a00ea]/10 via-blue-50/80 to-indigo-50/60 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-slate-900 text-sm">
                    Payable Total ({cart.length} item{cart.length > 1 ? 's' : ''})
                  </span>
                  {showMobileItems ? (
                    <ChevronUp className="w-4 h-4 text-[#7a00ea] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#7a00ea] shrink-0" />
                  )}
                </div>
                <span className="text-slate-500 text-[11px] block">
                  {showMobileItems ? 'Hide items' : 'Tap to view items'} • Direct Download
                </span>
              </div>
              <span className="text-xl font-black text-[#7a00ea] shrink-0">
                {isFreeCheckout ? 'FREE' : `৳${finalTotal}`}
              </span>
            </button>

            {showMobileItems && (
              <div className="p-3.5 space-y-2.5 border-t border-purple-100 bg-white">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5 text-xs">
                    <img
                      src={item.thumbnail || '/logo.png'}
                      alt={item.name}
                      className="w-10 h-10 rounded-xl object-cover bg-slate-50 border border-slate-200/70 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 truncate">{item.name}</p>
                      {item.formats && item.formats.length > 0 && (
                        <p className="text-[10.5px] text-slate-400 truncate">{item.formats.join(', ')}</p>
                      )}
                    </div>
                    <span className="font-black text-slate-900 shrink-0">
                      {item.isFree ? 'FREE' : `৳${item.price}`}
                    </span>
                  </div>
                ))}
                {discount > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-emerald-600">
                    <span>Coupon Discount ({stateCouponCode})</span>
                    <span>-৳{discount}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Left Column: Customer Details & Payment */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <form onSubmit={handlePlaceOrder} id="checkout-form" className="space-y-5 sm:space-y-6">

              {/* Step 1: Customer Information */}
              <div className="bg-white p-4 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-4 sm:space-y-5 transition-all">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#7a00ea] to-blue-600 text-white text-xs font-black flex items-center justify-center shadow-xs shrink-0">
                      1
                    </span>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Customer Information</h2>
                      <p className="text-[11px] text-slate-400">Order & download confirmation details</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Full Name *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        placeholder="Enter your name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full bg-slate-50/80 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-900 font-medium placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5">Phone Number (Bangladesh) *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        inputMode="tel"
                        maxLength={14}
                        required
                        placeholder="017XXXXXXXX"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full bg-slate-50/80 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-900 font-medium placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1.5">Account Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        disabled
                        value={user?.email || 'Login required'}
                        className="w-full bg-slate-100/90 border border-slate-200/80 rounded-2xl pl-10 pr-20 sm:pr-24 py-3 text-xs sm:text-sm text-slate-600 font-medium truncate cursor-not-allowed"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Linked
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1.5 block">
                      Your digital files will be linked to this account for lifetime access.
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 2: Payment Section */}
              {!isFreeCheckout ? (
                <div className="bg-white p-4 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-5 sm:space-y-6 transition-all">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#7a00ea] to-blue-600 text-white text-xs font-black flex items-center justify-center shadow-xs shrink-0">
                        2
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">Select Payment Method (BDT ৳)</h2>
                        <p className="text-[11px] text-slate-400 truncate">Choose bKash or Nagad Personal wallet</p>
                      </div>
                    </div>
                    <span className="text-[10.5px] sm:text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      Personal
                    </span>
                  </div>

                  {/* bKash & Nagad Selection Cards with Official Logos */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                    {/* bKash Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('bKash');
                        setCopiedNumber(false);
                      }}
                      className={`group relative p-3 sm:p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex items-center justify-between gap-2 ${
                        isBkash
                          ? 'border-[#E2136E] bg-[#E2136E]/[0.04] ring-4 ring-[#E2136E]/10 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-pink-200 hover:bg-pink-50/30'
                      }`}
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <img
                          src="/images/bkash-logo.svg"
                          alt="bKash Official Logo"
                          className="h-7 sm:h-9 w-auto object-contain object-left transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span className="text-[10.5px] sm:text-[11px] font-bold text-slate-500 whitespace-nowrap truncate">
                          বিকাশ • Personal
                        </span>
                      </div>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                        isBkash ? 'bg-[#E2136E] text-white scale-100' : 'border-2 border-slate-300 bg-white'
                      }`}>
                        {isBkash && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>

                    {/* Nagad Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('Nagad');
                        setCopiedNumber(false);
                      }}
                      className={`group relative p-3 sm:p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex items-center justify-between gap-2 ${
                        !isBkash
                          ? 'border-[#F25C19] bg-[#F25C19]/[0.04] ring-4 ring-[#F25C19]/10 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/30'
                      }`}
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <img
                          src="/images/nagad-logo.svg"
                          alt="Nagad Official Logo"
                          className="h-7 sm:h-9 w-auto object-contain object-left transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span className="text-[10.5px] sm:text-[11px] font-bold text-slate-500 whitespace-nowrap truncate">
                          নগদ • Personal
                        </span>
                      </div>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                        !isBkash ? 'bg-[#F25C19] text-white scale-100' : 'border-2 border-slate-300 bg-white'
                      }`}>
                        {!isBkash && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  </div>

                  {/* Highlighted Payment Number & Bangla Instructions Box */}
                  <div className={`rounded-2xl border p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 transition-colors duration-200 ${
                    isBkash
                      ? 'bg-gradient-to-br from-pink-50/80 via-white to-rose-50/40 border-pink-200/80'
                      : 'bg-gradient-to-br from-orange-50/80 via-white to-amber-50/40 border-orange-200/80'
                  }`}>
                    {/* Wallet Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shadow-2xs shrink-0">
                          <img
                            src={isBkash ? '/images/bkash-logo.svg' : '/images/nagad-logo.svg'}
                            alt={isBkash ? 'bKash' : 'Nagad'}
                            className="h-5 sm:h-6 w-auto object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900 block">
                            {isBkash ? 'বিকাশ পার্সোনাল (Send Money)' : 'নগদ পার্সোনাল (Send Money)'}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            নিচের পার্সোনাল নম্বরে সেন্ড মানি করুন
                          </span>
                        </div>
                      </div>

                      <span className={`self-start sm:self-auto text-xs font-extrabold px-3 py-1.5 rounded-full border ${
                        isBkash
                          ? 'bg-pink-100/80 text-[#C40D5D] border-pink-200'
                          : 'bg-orange-100/80 text-[#C83E0B] border-orange-200'
                      }`}>
                        মোট: ৳{finalTotal} টাকা (BDT)
                      </span>
                    </div>

                    {/* Large, High-Contrast Number Card */}
                    <div className={`bg-white rounded-2xl p-3.5 sm:p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
                      isBkash ? 'border-pink-200' : 'border-orange-200'
                    }`}>
                      <div className="space-y-0.5 text-center sm:text-left">
                        <span className="text-[11px] font-bold text-slate-500 block">
                          {isBkash ? 'বিকাশ পার্সোনাল নম্বর (bKash Personal)' : 'নগদ পার্সোনাল নম্বর (Nagad Personal)'}
                        </span>
                        <div className={`text-[26px] sm:text-3xl font-black font-mono tracking-wider select-all break-all ${
                          isBkash ? 'text-[#C40D5D]' : 'text-[#D63A0B]'
                        }`}>
                          {activePaymentNumber}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 sm:py-2.5 rounded-xl text-xs font-extrabold transition-all duration-200 cursor-pointer active:scale-95 shrink-0 ${
                          copiedNumber
                            ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                            : isBkash
                            ? 'bg-[#E2136E] hover:bg-[#c80f60] text-white shadow-sm shadow-pink-500/20'
                            : 'bg-[#F25C19] hover:bg-[#db4e10] text-white shadow-sm shadow-orange-500/20'
                        }`}
                      >
                        {copiedNumber ? (
                          <>
                            <Check className="w-4 h-4 stroke-[2.5]" />
                            <span>কপি হয়েছে!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>নম্বর কপি করুন</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Clear Bangla Step-by-Step Instructions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 text-xs text-slate-700 pt-0.5">
                      <div className="flex items-start gap-2.5 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 leading-relaxed">
                        <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 text-white mt-0.5 ${
                          isBkash ? 'bg-[#E2136E]' : 'bg-[#F25C19]'
                        }`}>১</span>
                        <span>
                          {isBkash ? (
                            <>আপনার <strong>bKash অ্যাপ</strong> ওপেন করুন অথবা <strong>*247#</strong> ডায়াল করুন।</>
                          ) : (
                            <>আপনার <strong>Nagad অ্যাপ</strong> ওপেন করুন অথবা <strong>*167#</strong> ডায়াল করুন।</>
                          )}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 leading-relaxed">
                        <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 text-white mt-0.5 ${
                          isBkash ? 'bg-[#E2136E]' : 'bg-[#F25C19]'
                        }`}>২</span>
                        <span>উপরের পার্সোনাল নম্বরে <strong>Send Money (সেন্ড মানি)</strong> করুন।</span>
                      </div>
                      <div className="flex items-start gap-2.5 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 leading-relaxed">
                        <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 text-white mt-0.5 ${
                          isBkash ? 'bg-[#E2136E]' : 'bg-[#F25C19]'
                        }`}>৩</span>
                        <span>সঠিক পরিমাণ <strong>৳{finalTotal} টাকা (BDT)</strong> পাঠান।</span>
                      </div>
                      <div className="flex items-start gap-2.5 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 leading-relaxed">
                        <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 text-white mt-0.5 ${
                          isBkash ? 'bg-[#E2136E]' : 'bg-[#F25C19]'
                        }`}>৪</span>
                        <span>পেমেন্ট শেষে <strong>Transaction ID (TrxID)</strong> নিচে লিখুন।</span>
                      </div>
                    </div>
                  </div>

                  {/* Transaction ID Input */}
                  <div className="space-y-1.5 text-xs">
                    <label className="font-extrabold text-slate-800 block">
                      Transaction ID (TrxID) লিখুন <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: BL92KJ78X"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      maxLength={20}
                      className="w-full bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-3.5 font-mono text-sm font-black uppercase tracking-widest text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all duration-200"
                    />
                    <p className="text-[11px] text-slate-400">
                      পেমেন্ট ভেরিফাই হওয়ার সাথে সাথেই আপনার একাউন্টে ডাউনলোড অ্যাক্সেস চালু হয়ে যাবে।
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 p-5 sm:p-6 rounded-2xl sm:rounded-3xl text-emerald-900 space-y-2 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-600" />
                    <h3 className="font-extrabold text-sm">Free Checkout Entitlement</h3>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Your total amount is ৳0. Clicking "Complete Free Acquisition" will instantly grant lifetime download entitlements to your library.
                  </p>
                </div>
              )}

              {errorMessage && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-rose-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </form>
          </div>

          {/* Right Summary Sidebar */}
          <div className="lg:col-span-5">
            <div className="bg-white p-4 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-4 sm:space-y-5 lg:sticky lg:top-28">
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                <h2 className="font-extrabold text-base text-slate-900">Order Overview</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                  {cart.length} item{cart.length > 1 ? 's' : ''}
                </span>
              </div>

              {/* List of items */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1 no-scrollbar">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50/70 border border-slate-100">
                    <img
                      src={item.thumbnail || '/logo.png'}
                      alt={item.name}
                      className="w-12 h-12 rounded-xl object-cover bg-white border border-slate-200/60 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                      {item.formats && item.formats.length > 0 && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{item.formats.join(', ')}</p>
                      )}
                    </div>
                    <span className="text-xs font-black text-slate-900 shrink-0 bg-white px-2.5 py-1 rounded-lg border border-slate-200/70">
                      {item.isFree ? 'FREE' : `৳${item.price}`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price breakdown */}
              <div className="pt-4 border-t border-dashed border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-800">৳{subtotal}</span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-600 font-semibold">
                    <span>Coupon Discount ({stateCouponCode})</span>
                    <span>-৳{discount}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-600">
                  <span>Digital Delivery</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                    <Zap className="w-3 h-3" /> Direct Download
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-extrabold text-slate-900">
                  <span>Payable Total</span>
                  <span className="text-2xl text-[#7a00ea] font-black">৳{finalTotal}</span>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-gradient-to-r from-[#7a00ea] to-blue-600 hover:from-[#6800c9] hover:to-blue-700 text-white font-extrabold text-sm shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? "Processing Order..."
                    : isFreeCheckout
                    ? "Complete Free Acquisition"
                    : `Confirm & Pay ৳${finalTotal}`}
                </span>
              </button>

              <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Verified Checkout
                </span>
                <span>•</span>
                <span>Instant Library Access</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
