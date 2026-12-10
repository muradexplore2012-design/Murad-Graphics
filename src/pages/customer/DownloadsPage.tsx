import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getUserEntitlements, recordDownloadEvent, getProductById, getUserOrders, deleteUserEntitlement } from '../../services/api';
import { DownloadEntitlement, Product, ProductVersionOption } from '../../types';
import { Download, FileText, KeyRound, Copy, Check, X, FolderDown, Trash2, Layers } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoginRequiredModal } from '../../components/ui/LoginRequiredModal';

export const DownloadsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [entitlements, setEntitlements] = useState<DownloadEntitlement[]>(() => {
    try {
      if (typeof window !== 'undefined') {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('mg_user_entitlements_') || k.startsWith('mg_cache_entitlements_'))) {
            const raw = localStorage.getItem(k);
            if (raw) {
              const list = JSON.parse(raw);
              if (Array.isArray(list) && list.length > 0) return list;
            }
          }
        }
        const sessionRaw = sessionStorage.getItem('mg_cache_entitlements_current');
        if (sessionRaw) return JSON.parse(sessionRaw);
      }
    } catch {}
    return [];
  });
  const [productCache, setProductCache] = useState<Record<string, Product>>({});
  const [loading, setLoading] = useState<boolean>(() => entitlements.length === 0);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal for downloadable file ZIP Password
  const [activeDownloadModal, setActiveDownloadModal] = useState<{
    productName: string;
    zipPassword?: string;
    downloadUrl?: string;
    instructions?: string;
    productType?: string;
    versions?: ProductVersionOption[];
    selectedVersionId?: string;
  } | null>(null);


  // Freeze background scrolling when modal is open
  useEffect(() => {
    if (activeDownloadModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [activeDownloadModal]);

  useEffect(() => {
    let isMounted = true;
    const fetchEntitlements = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      
      // If we don't already have cached items, check localStorage first for instant 0ms load
      const userStorageKey = `mg_user_entitlements_${user.uid}`;
      const cachedKey = `mg_cache_entitlements_${user.uid}`;
      try {
        const cachedRaw = localStorage.getItem(userStorageKey) || localStorage.getItem(cachedKey) || sessionStorage.getItem(cachedKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEntitlements(parsed);
            setLoading(false);
          }
        }
      } catch {}

      try {
        const [ents, orders] = await Promise.all([
          getUserEntitlements(user.uid, user.email || undefined),
          getUserOrders(user.uid, user.email || undefined).catch(() => [])
        ]);

        // Read deleted blacklist to prevent resurrection of deleted items on refresh
        const deletedProductIds = new Set<string>();
        try {
          const rawDel = localStorage.getItem(`mg_deleted_product_ids_${user.uid}`);
          if (rawDel) {
            const list = JSON.parse(rawDel);
            if (Array.isArray(list)) list.forEach(id => deletedProductIds.add(id));
          }
        } catch {}

        const combined = ents.filter(e => !deletedProductIds.has(e.productId));
        const existingProductIds = new Set(combined.map(e => e.productId));

        // Fallback: If any verified order has items not yet in entitlements, include them
        orders.forEach(order => {
          if (order.status === 'deleted' || (order as any).hiddenByUser) return;
          if (
            order.paymentStatus === 'verified' || 
            order.subtotal === 0 || 
            order.paymentMethod === 'free_checkout' || 
            order.paymentMethod === 'free' || 
            order.paymentMethod === 'Free Download'
          ) {
            order.items?.forEach(item => {
              if (deletedProductIds.has(item.productId)) return; // Never resurrect deleted items
              if (!existingProductIds.has(item.productId)) {
                existingProductIds.add(item.productId);
                combined.push({
                  id: `order_${order.id}_${item.productId}`,
                  userId: user.uid,
                  userEmail: user.email || '',
                  productId: item.productId,
                  productName: item.name,
                  productSlug: item.slug,
                  thumbnail: item.thumbnail,
                  orderId: order.id,
                  isFree: item.isFree,
                  zipPassword: item.zipPassword || '',
                  deliveryMethod: item.deliveryMethod,
                  accessGrantedAt: order.createdAt,
                  downloadCount: 0,
                  status: 'active'
                });
              }
            });
          }
        });

        if (isMounted) {
          setEntitlements(combined);
          setLoading(false); // Instant render without waiting for individual product details!
          try {
            localStorage.setItem(userStorageKey, JSON.stringify(combined));
            localStorage.setItem(cachedKey, JSON.stringify(combined));
            sessionStorage.setItem(cachedKey, JSON.stringify(combined));
            sessionStorage.setItem('mg_cache_entitlements_current', JSON.stringify(combined));
          } catch {}
        }

        // Fetch products in background asynchronously without blocking the UI
        const uniqueProductIds = Array.from(new Set(combined.map(e => e.productId)));
        Promise.all(
          uniqueProductIds.map(id => getProductById(id).catch(() => null))
        ).then(productsList => {
          if (!isMounted) return;
          const pMap: Record<string, Product> = {};
          productsList.forEach(p => {
            if (p) pMap[p.id] = p;
          });
          setProductCache(pMap);
        }).catch(() => {});

      } catch (err) {
        console.error("Error loading entitlements:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchEntitlements();
    return () => {
      isMounted = false;
    };
  }, [user]);

    const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteEntitlement = async (ent: DownloadEntitlement) => {
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে "${ent.productName}" আপনার লাইব্রেরি থেকে ডিলিট করতে চান?`)) {
      return;
    }
    setDeletingId(ent.id);
    try {
      // 1. Optimistically remove from UI
      setEntitlements(prev => {
        const next = prev.filter(e => e.id !== ent.id);
        try {
          if (user) {
            localStorage.setItem(`mg_user_entitlements_${user.uid}`, JSON.stringify(next));
            localStorage.setItem(`mg_cache_entitlements_${user.uid}`, JSON.stringify(next));
            sessionStorage.setItem(`mg_cache_entitlements_${user.uid}`, JSON.stringify(next));
            sessionStorage.setItem('mg_cache_entitlements_current', JSON.stringify(next));
          }
        } catch {}
        return next;
      });

      // 2. Add to deleted blacklist in localStorage so it NEVER reappears on refresh
      if (user && ent.productId) {
        try {
          const delKey = `mg_deleted_product_ids_${user.uid}`;
          const raw = localStorage.getItem(delKey);
          const delList: string[] = raw ? JSON.parse(raw) : [];
          if (!delList.includes(ent.productId)) {
            delList.push(ent.productId);
            localStorage.setItem(delKey, JSON.stringify(delList));
          }
        } catch {}
      }

      // 3. Delete / mark deleted in Firestore
      if (user) {
        await deleteUserEntitlement(ent.id, user.uid, ent.productId);
      }
    } catch (err: any) {
      console.error("Error deleting item from library:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadFile = async (entitlement: DownloadEntitlement) => {
    setDownloadingId(entitlement.id);
    try {
      // 1. Fetch real product to get the download file / google drive link
      const product = productCache[entitlement.productId] || await getProductById(entitlement.productId);
      if (!product) {
        alert("Product record could not be found.");
        return;
      }

      // 2. Audit the download event in Firestore
      await recordDownloadEvent(entitlement.id, entitlement.productId, user?.uid || '');

      const zipPass = entitlement.zipPassword || product.zipPassword || '';
      const validVersions =
        product.productType === 'software' &&
        product.hasMultipleVersions &&
        Array.isArray(product.versions)
          ? product.versions.filter((v) => v.label && v.downloadUrl)
          : [];

      if (validVersions.length > 0) {
        setActiveDownloadModal({
          productName: product.name,
          zipPassword: zipPass,
          downloadUrl: validVersions[0].downloadUrl,
          instructions: product.downloadInstructions,
          productType: product.productType,
          versions: validVersions,
          selectedVersionId: validVersions[0].id
        });
      } else if (product.deliveryMethod === 'google_drive' && product.googleDriveUrl) {
        setActiveDownloadModal({
          productName: product.name,
          zipPassword: zipPass,
          downloadUrl: product.googleDriveUrl,
          instructions: product.downloadInstructions,
          productType: product.productType
        });
      } else if (product.fileMetadata?.downloadUrl) {
        setActiveDownloadModal({
          productName: product.name,
          zipPassword: zipPass,
          downloadUrl: product.fileMetadata.downloadUrl,
          instructions: product.downloadInstructions,
          productType: product.productType
        });
      } else {
        alert("Digital download is being refreshed. Please contact support if this persists.");
      }
    } catch (e: any) {
      alert("Error initiating file download: " + e.message);
    } finally {
      setDownloadingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#7a00ea] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-slate-50/50">
        <LoginRequiredModal
          isOpen={true}
          onClose={() => navigate(-1)}
          type="downloads"
          redirectPath="/account/downloads"
          onCancelNavigateTo="/"
        />
        <div className="max-w-md mx-auto text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-purple-100 text-[#7a00ea] flex items-center justify-center shadow-inner">
            <Download className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900">ডাউনলোড লাইব্রেরি দেখতে আগে লগইন করুন</h2>
          <p className="text-xs text-slate-500">আপনার ক্রয়কৃত ডিজিটাল ডিজাইন ফাইল ও সফটওয়্যার এক্সেস করতে অনুগ্রহ করে একাউন্টে লগইন করুন।</p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/account/downloads')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#7a00ea] text-white rounded-2xl text-xs font-bold shadow-md hover:bg-[#6c00d4] transition-all cursor-pointer"
          >
            লগইন করুন (Log In Now)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl xl:max-w-[1400px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Pixzen BD Library</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Access and re-download your claimed and purchased digital assets, software & games
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : entitlements.length === 0 ? (
        <EmptyState
          icon={<FolderDown className="w-8 h-8 text-blue-600" />}
          title="No digital items found"
          description="You haven't claimed any freebies or completed any purchases yet."
          actionLabel="Explore Marketplace"
          actionHref="/shop"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
          {entitlements.map((ent) => {
            return (
              <div 
                key={ent.id} 
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative group"
              >
                {/* Delete button (Top Right) */}
                <button
                  type="button"
                  onClick={() => handleDeleteEntitlement(ent)}
                  disabled={deletingId === ent.id}
                  title="লাইব্রেরি থেকে ডিলিট করুন"
                  className="absolute top-3.5 right-3.5 p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer disabled:opacity-50 z-10"
                  aria-label="Delete item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="flex gap-4">
                  <img
                    src={ent.thumbnail || '/logo.png'}
                    alt={ent.productName}
                    className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-1.5 flex-wrap">
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ent.isFree ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {ent.isFree ? 'Free Claim' : 'Verified Purchase'}
                      </span>
                      {productCache[ent.productId]?.productType === 'software' &&
                        productCache[ent.productId]?.hasMultipleVersions &&
                        (productCache[ent.productId]?.versions?.length || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/70">
                          <Layers className="w-2.5 h-2.5" />
                          <span>{productCache[ent.productId]?.versions?.map(v => v.label).join(' • ')}</span>
                        </span>
                      )}
                    </div>

                    <Link to={`/product/${ent.productSlug}`}>
                      <h3 className="font-bold text-slate-900 text-sm hover:text-blue-600 line-clamp-2">
                        {ent.productName}
                      </h3>
                    </Link>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Added: {new Date(ent.accessGrantedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* ZIP Extraction Password chip */}
                {ent.zipPassword && (
                  <div className="mt-3 p-2.5 bg-purple-50 border border-purple-200/80 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-purple-900 font-semibold text-[11px]">
                      <KeyRound className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>ZIP Pass:</span>
                      <span className="font-mono font-black bg-white px-2 py-0.5 rounded border border-purple-200 text-[#7a00ea] tracking-wider">
                        {ent.zipPassword}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(ent.zipPassword || '');
                        setCopiedId(ent.id);
                        setTimeout(() => setCopiedId(null), 2000);
                      }}
                      className="text-[11px] font-bold text-purple-700 hover:text-purple-950 flex items-center gap-1 cursor-pointer bg-white px-2 py-1 rounded-md border border-purple-200 shadow-2xs active:scale-95 transition-all"
                    >
                      {copiedId === ent.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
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
                )}

                {/* Bottom Action Area */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Downloaded: {ent.downloadCount || 0} times
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDeleteEntitlement(ent)}
                      disabled={deletingId === ent.id}
                      title="লাইব্রেরি থেকে ডিলিট করুন"
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-rose-600 bg-rose-50/70 hover:bg-rose-100 rounded-xl text-xs font-semibold transition-all cursor-pointer border border-rose-200/80 active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Delete</span>
                    </button>
                    <button
                    onClick={() => handleDownloadFile(ent)}
                    disabled={downloadingId === ent.id}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingId === ent.id ? "Opening..." : "Download File"}</span>
                  </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= FILE DOWNLOAD / ZIP PASSWORD POPUP MODAL ================= */}
      {activeDownloadModal && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setActiveDownloadModal(null)}
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl border border-slate-100 relative animate-in zoom-in-95 duration-200 my-auto"
          >
            {/* Fixed Top Header */}
            <div className="px-5 pt-5 pb-3.5 border-b border-slate-100 relative text-center shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setActiveDownloadModal(null)}
                aria-label="Close modal"
                className="absolute top-3.5 right-3.5 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-11 h-11 mx-auto mb-2 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shadow-xs">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 px-6">
                ডাউনলোড ও ফাইল এক্সেস
              </h3>
              <p className="text-xs text-slate-500 font-medium line-clamp-2 mt-0.5 px-4">
                {activeDownloadModal.productName}
              </p>
            </div>

            {/* Scrollable Body (Version Picker + ZIP Password + Instructions) */}
            <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-4">
              {/* Multi-Version Selector Tabs (if Software has multiple versions) */}
              {activeDownloadModal.versions && activeDownloadModal.versions.length > 0 && (() => {
                const selectedVer =
                  activeDownloadModal.versions.find(v => v.id === activeDownloadModal.selectedVersionId) ||
                  activeDownloadModal.versions[0];
                return (
                  <div className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#7a00ea]" />
                        <span>ভার্সন সিলেক্ট করুন:</span>
                      </span>
                      {selectedVer?.fileSize && (
                        <span className="text-[10px] font-bold text-slate-500">
                          Size: {selectedVer.fileSize}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDownloadModal.versions.map((ver) => {
                        const isSelected = selectedVer?.id === ver.id;
                        return (
                          <button
                            key={ver.id}
                            type="button"
                            onClick={() =>
                              setActiveDownloadModal(prev =>
                                prev ? { ...prev, selectedVersionId: ver.id, downloadUrl: ver.downloadUrl } : prev
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                              isSelected
                                ? 'bg-[#7a00ea] text-white border-[#7a00ea] shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                            }`}
                          >
                            {ver.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* ZIP Password Notice (If Product has Password) */}
              {activeDownloadModal.zipPassword ? (
                <div className="space-y-3 p-3.5 sm:p-4 bg-purple-50/80 border border-purple-200/90 rounded-2xl">
                  <div className="flex items-start gap-2.5">
                    <KeyRound className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      ফাইলটি <strong className="text-purple-950 font-black">ZIP</strong> আকারে রয়েছে। ফাইলটি ডাউনলোড করার পর আনজিপ (Unzip/Extract) করতে নিচের <strong className="text-purple-950 font-black">পাসওয়ার্ডটি</strong> প্রয়োজন হবে:
                    </p>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-purple-200 flex items-center justify-between shadow-2xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Unzip Password</span>
                      <span className="font-mono text-2xl font-black text-[#7a00ea] tracking-widest select-all">
                        {activeDownloadModal.zipPassword}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(activeDownloadModal.zipPassword || '');
                        setCopiedId('modal_copied');
                        setTimeout(() => setCopiedId(null), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
                    >
                      {copiedId === 'modal_copied' ? (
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
              ) : (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 text-center">
                  ফাইলটি আপনার ডিভাইসে ডাউনলোড হচ্ছে। কোনো সমস্যা হলে নিচের বাটন দিয়ে পুনরায় ডাউনলোড করতে পারেন।
                </div>
              )}

              {/* How to Use / Instructions in DownloadsPage */}
              <div className="p-3.5 sm:p-4 bg-blue-50/80 border border-blue-200/90 rounded-2xl text-xs space-y-2 text-left">
                <div className="flex items-center gap-2 font-bold text-blue-950">
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>কিভাবে কি করতে হবে / নির্দেশাবলী:</span>
                </div>
                
                {activeDownloadModal.instructions ? (
                  <div className="text-slate-700 leading-relaxed font-medium whitespace-pre-line bg-white/70 p-3 rounded-xl border border-blue-100">
                    {activeDownloadModal.instructions}
                  </div>
                ) : (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-700 font-medium leading-relaxed">
                    <li>নিচের সবুজ বাটন থেকে ফাইলটি ডাউনলোড করুন।</li>
                    {activeDownloadModal.zipPassword && (
                      <li>ফাইলটি আনজিপ (Extract) করার সময় ওপরের পাসওয়ার্ডটি দিন।</li>
                    )}
                    {activeDownloadModal.productType === 'game' ? (
                      <li>আনজিপ করার পর ভেতরের <strong className="font-mono text-blue-700">Setup.exe</strong> বা গেম ফাইলটি রান করুন।</li>
                    ) : activeDownloadModal.productType === 'software' ? (
                      <li>আনজিপ করার পর <strong className="font-mono text-blue-700">Setup / Installer</strong> ফাইলটি ওপেন করে ইন্সটল করুন।</li>
                    ) : (
                      <li>ফাইলটি আপনার ডিভাইসে ওপেন করে ব্যবহার করুন।</li>
                    )}
                  </ol>
                )}
              </div>
            </div>

            {/* Fixed Bottom Actions */}
            <div className="px-5 pt-3 pb-4 sm:pb-5 border-t border-slate-100 bg-slate-50/80 space-y-2 shrink-0">
              {(() => {
                const selectedVer = activeDownloadModal.versions?.find(
                  v => v.id === activeDownloadModal.selectedVersionId
                ) || activeDownloadModal.versions?.[0];
                const effectiveUrl = selectedVer?.downloadUrl || activeDownloadModal.downloadUrl;
                if (!effectiveUrl) return null;
                return (
                  <button
                    type="button"
                    onClick={() => window.open(effectiveUrl, '_blank')}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {selectedVer
                        ? `${selectedVer.label} ভার্সন ডাউনলোড করুন (Google Drive)`
                        : 'ফাইলটি ডাউনলোড করুন (Google Drive Link)'}
                    </span>
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => setActiveDownloadModal(null)}
                className="w-full py-2.5 px-4 bg-slate-200/80 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                ঠিক আছে, বন্ধ করুন
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
