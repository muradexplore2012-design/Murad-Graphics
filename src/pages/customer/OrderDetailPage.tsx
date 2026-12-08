import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useLocation, Link } from 'react-router-dom';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Order } from '../../types';
import { CheckCircle2, Clock, XCircle, Download, KeyRound, Copy, Check, RefreshCw, ShieldAlert } from 'lucide-react';
import { TableSkeleton } from '../../components/ui/Skeletons';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justPlaced = Boolean((location.state as any)?.justPlaced);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedPass, setCopiedPass] = useState<string | null>(null);
  const [showZipModal, setShowZipModal] = useState<boolean>(false);
  const [showPendingModal, setShowPendingModal] = useState<boolean>(false);
  const [modalHandled, setModalHandled] = useState<boolean>(false);

  const fetchOrderOnce = async (isManualRefresh = false) => {
    if (!id) return;
    if (isManualRefresh) setRefreshing(true);
    try {
      if (id.startsWith('ent_')) {
        const entId = id.replace('ent_', '');
        const entSnap = await getDoc(doc(db, "downloadEntitlements", entId));
        if (entSnap.exists()) {
          const ent = entSnap.data();
          const fetchedOrder = {
            id,
            orderNumber: `FREE-${entId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'CLAIM'}`,
            userId: ent.userId,
            userEmail: ent.userEmail,
            items: [{
              productId: ent.productId,
              name: ent.productName,
              slug: ent.productSlug,
              price: 0,
              thumbnail: ent.thumbnail,
              isFree: true,
              formats: [],
              zipPassword: ent.zipPassword || '',
              deliveryMethod: ent.deliveryMethod || 'direct_upload',
            }],
            subtotal: 0,
            discount: 0,
            total: 0,
            currency: 'BDT',
            paymentMethod: 'free_checkout',
            paymentStatus: 'verified',
            createdAt: ent.accessGrantedAt || new Date().toISOString(),
            updatedAt: ent.accessGrantedAt || new Date().toISOString()
          } as Order;
          setOrder(fetchedOrder);
        }
        return;
      }

      const snap = await getDoc(doc(db, "orders", id));
      if (snap.exists()) {
        setOrder({ id: snap.id, ...snap.data() } as Order);
      }
    } catch (e) {
      console.error("Error fetching order:", e);
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!id) return;

    if (id.startsWith('ent_')) {
      fetchOrderOnce();
      return;
    }

    // Real-time listener so when Admin approves, page unlocks automatically
    const unsub = onSnapshot(
      doc(db, "orders", id),
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as Order;
          setOrder(data);
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error listening to order:", err);
        fetchOrderOnce();
      }
    );

    return () => unsub();
  }, [id]);

  // Trigger appropriate modal ONLY when status is known
  useEffect(() => {
    if (!order || modalHandled) return;
    if (justPlaced) {
      if (order.paymentStatus === 'verified') {
        setShowZipModal(true);
        setModalHandled(true);
      } else if (order.paymentStatus === 'pending') {
        setShowPendingModal(true);
        setModalHandled(true);
      }
    }
  }, [order, justPlaced, modalHandled]);

  // Auto-transition from Pending Modal to Verified Modal if Admin approves while user is waiting
  useEffect(() => {
    if (order?.paymentStatus === 'verified' && showPendingModal) {
      setShowPendingModal(false);
      setShowZipModal(true);
    }
  }, [order?.paymentStatus, showPendingModal]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Order Not Found</h2>
        <p className="text-slate-500 text-sm mt-2">Could not find record for order #{id}.</p>
        <Link to="/account" className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">
          View My Orders
        </Link>
      </div>
    );
  }

  const isVerified = order.paymentStatus === 'verified';
  const isPending = order.paymentStatus === 'pending';
  const zipItems = order.items.filter((item) => Boolean(item.zipPassword));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">

      {/* 1A. Pending Order Popup Modal (when order is waiting for Admin approval) */}
      {isPending && showPendingModal && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setShowPendingModal(false)}
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex items-center justify-center p-3.5 sm:p-4 bg-slate-900/75 backdrop-blur-md animate-in fade-in overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-amber-200 shadow-2xl text-center space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
              <Clock className="w-8 h-8 animate-pulse" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold uppercase tracking-wide">
                Pending Verification
              </span>
              <h2 className="text-xl font-black text-slate-900">
                আপনার অর্ডারটি পেন্ডিং-এ আছে!
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                আপনার অর্ডার (<strong>#{order.orderNumber}</strong>) এবং পেমেন্ট তথ্য গ্রহণ করা হয়েছে। আমাদের অ্যাডমিন টিম আপনার পেমেন্ট যাচাই করছে—এতে সাধারণত <strong>২ থেকে ৩ মিনিট</strong> সময় লাগবে।
              </p>
            </div>

            <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200/80 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">পেমেন্ট মাধ্যম:</span>
                <span className="font-bold text-slate-900">{order.paymentMethod || 'Mobile Banking'}</span>
              </div>
              {order.transactionId && (
                <div className="flex items-center justify-between text-slate-700">
                  <span className="text-slate-500">Transaction ID:</span>
                  <span className="font-mono font-bold text-slate-900">{order.transactionId}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">মোট পরিমাণ:</span>
                <span className="font-black text-[#7a00ea]">৳{order.total} টাকা</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-2 text-left text-[11px] text-slate-600 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                অ্যাডমিন পেমেন্ট অ্যাপ্রুভ করার সাথে সাথেই আপনার ডাউনলোড লিংক ও আনজিপ পাসওয়ার্ড আনলক হয়ে যাবে।
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPendingModal(false)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-extrabold shadow-md shadow-amber-500/20 transition-all active:scale-[0.98] cursor-pointer"
            >
              ঠিক আছে, অপেক্ষা করছি
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* 1B. Verified Order ZIP Password Modal (ONLY when Admin verified or Free checkout) */}
      {isVerified && showZipModal && zipItems.length > 0 && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setShowZipModal(false)}
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl text-center space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain my-auto"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-900">আপনার অর্ডারটি সফল হয়েছে!</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                আপনার ফাইলটি ZIP ফরম্যাটে রয়েছে। ফাইলটি ডাউনলোড করার পর আনজিপ (Unzip) করতে নিচের পাসওয়ার্ডটি ব্যবহার করুন:
              </p>
            </div>

            <div className="p-4 bg-purple-50 rounded-2xl border-2 border-dashed border-purple-300 space-y-2">
              <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block">
                আনজিপ করার পাসওয়ার্ড
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {zipItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-purple-200 shadow-xs">
                    {zipItems.length > 1 && (
                      <span className="text-xs text-slate-500 font-medium truncate max-w-[100px]">{item.name}:</span>
                    )}
                    <span className="font-mono text-xl font-black text-[#7a00ea] tracking-widest">{item.zipPassword}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(item.zipPassword || '');
                        setCopiedPass(item.zipPassword || '');
                        setTimeout(() => setCopiedPass(null), 2500);
                      }}
                      className="px-2.5 py-1 bg-[#7a00ea] hover:bg-[#6c00d4] text-white text-[11px] font-bold rounded-lg shadow-xs transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPass === item.zipPassword ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              পাসওয়ার্ডটি কপি করে সংরক্ষণ করুন। এটি আপনার অর্ডার ও ডাউনলোড পেজেও থাকবে।
            </p>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowZipModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                ঠিক আছে
              </button>
              <Link
                to="/account/downloads"
                className="w-1/2 py-2.5 rounded-xl bg-[#7a00ea] hover:bg-[#6c00d4] text-white text-xs font-bold shadow-md shadow-purple-600/20 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ডাউনলোড পেজ</span>
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 2. Permanent ZIP Password Card (ONLY shown after Admin verifies payment!) */}
      {isVerified && zipItems.length > 0 && (
        <div className="p-5 sm:p-6 rounded-3xl bg-purple-50/80 border-2 border-purple-200 text-slate-800 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
            <KeyRound className="w-5 h-5 text-[#7a00ea]" />
            <span>ফাইল আনজিপ (Unzip) করার পাসওয়ার্ড</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            আপনার অর্ডারের ফাইলটি ZIP আকারে রয়েছে। ফাইলটি ডাউনলোড করার পর আনজিপ (Extract) করার জন্য নিচের পাসওয়ার্ডটি প্রয়োজন হবে:
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {zipItems.map((item, i) => (
              <div key={i} className="flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-2xl border border-purple-200 shadow-xs">
                {zipItems.length > 1 && (
                  <span className="text-xs text-slate-500 font-medium truncate max-w-[120px]">{item.name}:</span>
                )}
                <span className="font-mono text-lg font-black text-[#7a00ea] tracking-wider">{item.zipPassword}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(item.zipPassword || '');
                    setCopiedPass(item.zipPassword || '');
                    setTimeout(() => setCopiedPass(null), 2500);
                  }}
                  className="px-2.5 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 text-[11px] font-bold rounded-lg transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                  title="Copy Password"
                >
                  {copiedPass === item.zipPassword ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status banner */}
      <div className={`p-6 sm:p-8 rounded-3xl border text-center space-y-3 ${
        isVerified 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
          : isPending
          ? 'bg-amber-50 border-amber-200 text-amber-900'
          : 'bg-rose-50 border-rose-200 text-rose-900'
      }`}>
        <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-white shadow-sm">
          {isVerified ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          ) : isPending ? (
            <Clock className="w-6 h-6 text-amber-600" />
          ) : (
            <XCircle className="w-6 h-6 text-rose-600" />
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold">
          {isVerified
            ? "অর্ডার অনুমোদিত হয়েছে (Verified)!"
            : isPending
            ? "পেমেন্ট যাচাই চলছে (Pending)"
            : `Order ${order.paymentStatus}`}
        </h1>

        <p className="text-xs sm:text-sm max-w-md mx-auto leading-relaxed opacity-90">
          {isVerified
            ? "ধন্যবাদ! আপনার পেমেন্ট যাচাই সম্পন্ন হয়েছে। নিচের বাটনে ক্লিক করে আপনার ডাউনলোড লাইব্রেরি থেকে ফাইলটি ডাউনলোড করতে পারবেন।"
            : isPending
            ? `আপনার অর্ডার (#${order.orderNumber}) বর্তমানে পেন্ডিং-এ আছে। ${order.paymentMethod || 'Mobile Banking'} পেমেন্টটি অ্যাডমিন টিম যাচাই করছে—এতে সাধারণত ২-৩ মিনিট সময় লাগবে। অ্যাডমিন অ্যাপ্রুভ করলেই আনজিপ পাসওয়ার্ড ও ডাউনলোড লিংক আনলক হয়ে যাবে।`
            : "এই অর্ডারটি বাতিল করা হয়েছে বা পেমেন্ট যাচাইয়ে সফল হয়নি।"}
        </p>

        {isVerified && (
          <div className="pt-2">
            <Link
              to="/account/downloads"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              <Download className="w-4 h-4" />
              <span>ডাউনলোড পেজে যান (My Downloads)</span>
            </Link>
          </div>
        )}

        {isPending && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchOrderOnce(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'চেক করা হচ্ছে...' : 'স্ট্যাটাস চেক করুন'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Order specifics */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
          <div>
            <span className="text-slate-400">Order Number:</span>
            <span className="font-mono font-bold text-slate-800 ml-2">#{order.orderNumber}</span>
          </div>
          <div>
            <span className="text-slate-400">Date:</span>
            <span className="text-slate-700 ml-2 font-medium">
              {new Date(order.createdAt).toLocaleDateString()}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Payment Status:</span>
            <span className={`ml-2 font-bold uppercase ${
              isVerified ? 'text-emerald-600' : isPending ? 'text-amber-600' : 'text-rose-600'
            }`}>
              {order.paymentStatus}
            </span>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ordered Assets</h3>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
              <img
                src={item.thumbnail || '/logo.png'}
                alt={item.name}
                className="w-12 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                <p className="text-[10px] text-slate-400">{item.formats?.join(', ')}</p>
              </div>
              <span className="text-xs font-black text-slate-900 shrink-0">
                {item.isFree ? 'FREE' : `৳${item.price}`}
              </span>
            </div>
          ))}
        </div>

        {/* Pricing breakdown */}
        <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>৳{order.subtotal}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Discount</span>
              <span>-৳{order.discount}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-100">
            <span>Total Paid</span>
            <span className="text-blue-600">৳{order.total}</span>
          </div>
          {order.transactionId && (
            <div className="flex justify-between text-[11px] text-slate-400 pt-1">
              <span>Transaction Reference:</span>
              <span className="font-mono">{order.transactionId}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
