'use client';
import React, { useState, useEffect } from 'react';
import { BookOpen, X, Barcode, Heart, Clock, Star, FileText, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api';

/**
 * BookCopyDrawer
 * Single Responsibility: Renders book metadata, accessioned physical copies list, barcode stickers, reviews, and member reservation/wishlist actions.
 */
export default function BookCopyDrawer({
  book,
  onClose,
  canUpdate,
  activeRole = 'member',
  activeTenant,
  onOpenAddCopy,
  onOpenReplaceBarcode,
  onNavigate = () => {}
}) {
  const [detailTab, setDetailTab] = useState('info');
  const [reviewsData, setReviewsData] = useState({ reviews: [], avgRating: 0, totalReviews: 0 });
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [actionFeedback, setActionFeedback] = useState({ type: '', message: '' });
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [selectedPickupBranch, setSelectedPickupBranch] = useState('');
  const [isReservedByMember, setIsReservedByMember] = useState(false);
  const [memberLoanForBook, setMemberLoanForBook] = useState(null);
  const [renewing, setRenewing] = useState(false);

  const isMember = (activeRole || '').toLowerCase() === 'member';
  const targetBookId = book?.id || book?.bookId || book?.book_id || book?._id;

  useEffect(() => {
    if (targetBookId) {
      setLoadingReviews(true);
      api.get(`/member/reviews/${targetBookId}`)
        .then(res => setReviewsData(res || { reviews: [], avgRating: 0, totalReviews: 0 }))
        .catch(() => setReviewsData({ reviews: [], avgRating: 0, totalReviews: 0 }))
        .finally(() => setLoadingReviews(false));

      if (isMember) {
        api.get('/member/wishlist')
          .then(list => {
            if (Array.isArray(list)) {
              setIsInWishlist(list.some(item => item.bookId === targetBookId));
            }
          })
          .catch(() => null);

        api.get('/reservations')
          .then(resvs => {
            if (Array.isArray(resvs)) {
              const hasActive = resvs.some(r => r.bookId === targetBookId && ['pending', 'approved', 'ready'].includes(r.status));
              setIsReservedByMember(hasActive);
            }
          })
          .catch(() => null);

        api.get('/member/loans')
          .then(loansList => {
            if (Array.isArray(loansList)) {
              const activeLoan = loansList.find(l => (l.bookId === targetBookId || l.book_id === targetBookId) && ['issued', 'overdue'].includes(l.status));
              setMemberLoanForBook(activeLoan || null);
            }
          })
          .catch(() => null);
      }
    }
  }, [targetBookId, isMember]);

  if (!book) return null;

  const copies = book.copies || [];
  const availableCopies = copies.filter(c => c.status === 'available').length;
  const issuedCopies = copies.filter(c => c.status === 'issued').length;
  const reservedCopies = copies.filter(c => c.status === 'reserved').length;
  const damagedCopies = copies.filter(c => c.status === 'damaged' || c.condition === 'damaged').length;
  const lostCopies = copies.filter(c => c.status === 'lost' || c.condition === 'lost').length;

  const handleReserve = async () => {
    if (!targetBookId) {
      setActionFeedback({ type: 'error', message: 'Book identifier missing.' });
      return;
    }
    setReserving(true);
    setActionFeedback({ type: '', message: '' });
    try {
      await api.post('/reservations', {
        bookId: targetBookId,
        pickupBranchId: selectedPickupBranch || undefined
      });
      setIsReservedByMember(true);
      setActionFeedback({ type: 'success', message: 'Book reservation placed! You will be notified when ready for counter pickup.' });
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message || 'Failed to place reservation.' });
    } finally {
      setReserving(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!targetBookId) return;
    setWishlistLoading(true);
    try {
      if (isInWishlist) {
        await api.delete(`/member/wishlist/${targetBookId}`);
        setIsInWishlist(false);
        setActionFeedback({ type: 'success', message: 'Removed from your wishlist.' });
      } else {
        await api.post(`/member/wishlist/${targetBookId}`);
        setIsInWishlist(true);
        setActionFeedback({ type: 'success', message: 'Saved to your wishlist!' });
      }
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message || 'Failed to update wishlist.' });
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleRenew = async () => {
    if (!memberLoanForBook) return;
    setRenewing(true);
    setActionFeedback({ type: '', message: '' });
    try {
      const res = await api.post(`/member/loans/${memberLoanForBook.id}/renew`);
      setActionFeedback({ type: 'success', message: res.message || 'Book renewed successfully!' });
      if (res.newDueDate) {
        setMemberLoanForBook(prev => ({
          ...prev,
          dueDate: res.newDueDate,
          renewCount: (prev?.renewCount || 0) + 1,
          status: 'issued'
        }));
      }
    } catch (err) {
      setActionFeedback({ type: 'error', message: err.message || 'Renewal failed. Limit reached or title is reserved.' });
    } finally {
      setRenewing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen size={18} className="text-purple-600" /> {book.title}
            </h2>
            <p className="text-xs text-slate-500">ISBN: {book.isbn} • {book.author}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Feedback Alert */}
        {actionFeedback.message && (
          <div className={`px-5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-600 border-b border-emerald-500/20'
              : 'bg-rose-500/10 text-rose-600 border-b border-rose-500/20'
          }`}>
            {actionFeedback.type === 'success' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            {actionFeedback.message}
          </div>
        )}

        {/* Sub-tabs Bar (Shrink-0) */}
        <div className="flex border-b border-slate-200 dark:border-white/10 text-xs px-5 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50 overflow-x-auto">
          <button
            onClick={() => setDetailTab('info')}
            className={`px-4 py-2.5 font-bold border-b-2 transition whitespace-nowrap ${detailTab === 'info' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Metadata
          </button>
          <button
            onClick={() => setDetailTab('copies')}
            className={`px-4 py-2.5 font-bold border-b-2 transition whitespace-nowrap ${detailTab === 'copies' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Physical Copies ({copies.length})
          </button>
          <button
            onClick={() => setDetailTab('reviews')}
            className={`px-4 py-2.5 font-bold border-b-2 transition whitespace-nowrap ${detailTab === 'reviews' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Reader Reviews ({reviewsData.totalReviews || 0})
          </button>
          {!isMember && (
            <button
              onClick={() => setDetailTab('barcode')}
              className={`px-4 py-2.5 font-bold border-b-2 transition whitespace-nowrap ${detailTab === 'barcode' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Barcode Stickers
            </button>
          )}
        </div>

        {/* Scrollable Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {/* Member Active Borrowing Callout */}
          {isMember && memberLoanForBook && (
            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shrink-0">
                  <RefreshCw size={16} />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-indigo-950 dark:text-indigo-200">You Currently Have This Book Borrowed</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Barcode: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{memberLoanForBook.barcode}</span> &nbsp;•&nbsp;
                    Due Date: <span className="font-bold text-slate-900 dark:text-white">{new Date(memberLoanForBook.dueDate).toLocaleDateString()}</span> &nbsp;•&nbsp;
                    Renewals: <span className="font-bold text-slate-800 dark:text-slate-200">{memberLoanForBook.renewCount || 0} / 3</span>
                  </p>
                </div>
              </div>

              {memberLoanForBook.renewCount >= 3 ? (
                <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700 shrink-0">
                  Renewal Cap (3/3)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRenew}
                  disabled={renewing}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RefreshCw size={13} className={renewing ? 'animate-spin' : ''} />
                  {renewing ? 'Renewing...' : 'Renew Loan (+14d)'}
                </button>
              )}
            </div>
          )}

          {detailTab === 'info' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-bold">Publisher</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.publisher || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Publication Year</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.publishYear || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Edition</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.edition || '1st Edition'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Language</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.language || 'English'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Category / Genre</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.category || 'General'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Subject</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.subject || 'General Studies'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Pages</span>
                  <span className="text-slate-900 dark:text-white font-medium">{book.pages || 'N/A'}</span>
                </div>
                <div className="col-span-1 sm:col-span-2 space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block font-bold text-[11px]">Copy Inventory & Availability Status</span>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      🟢 {availableCopies} Available
                    </span>
                    <span className="px-2.5 py-1 rounded-lg font-semibold bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      🟡 {issuedCopies} Issued
                    </span>
                    {reservedCopies > 0 && (
                      <span className="px-2.5 py-1 rounded-lg font-semibold bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                        🟣 {reservedCopies} On Hold / Reserved
                      </span>
                    )}
                    {damagedCopies > 0 && (
                      <span className="px-2.5 py-1 rounded-lg font-semibold bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                        🔴 {damagedCopies} Damaged (In Repair)
                      </span>
                    )}
                    {lostCopies > 0 && (
                      <span className="px-2.5 py-1 rounded-lg font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                        ⚪ {lostCopies} Lost
                      </span>
                    )}
                  </div>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <span className="text-slate-400 block font-bold">Description</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">{book.description || 'No description recorded.'}</p>
                </div>
              </div>
            </div>
          )}

          {detailTab === 'copies' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Copy Inventory & Shelf Locations</span>
                {canUpdate && (
                  <button
                    onClick={() => onOpenAddCopy(book.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500 transition"
                  >
                    + Add New Copy
                  </button>
                )}
              </div>

              {copies.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs border border-dashed rounded-xl">
                  No physical copies accessioned for this title yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="p-2.5">Barcode</th>
                        <th className="p-2.5">Copy #</th>
                        <th className="p-2.5">Branch</th>
                        <th className="p-2.5">Shelf / Rack</th>
                        <th className="p-2.5">Condition</th>
                        <th className="p-2.5">Availability</th>
                        {!isMember && <th className="p-2.5 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {copies.map(c => (
                        <tr key={c.id}>
                          <td className="p-2.5 font-mono text-purple-600 dark:text-purple-400 font-bold">{c.barcode}</td>
                          <td className="p-2.5">Copy #{c.copyNumber || 1}</td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                              🏢 {c.branchName || (c.branchId ? 'Assigned Branch' : 'Main Campus')}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-600 dark:text-slate-300 font-medium">{c.rack || 'Floor 1 / Shelf A'}</td>
                          <td className="p-2.5 capitalize">{c.condition || 'Good'}</td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'available' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'}`}>
                              {c.status}
                            </span>
                          </td>
                          {!isMember && (
                            <td className="p-2.5 text-right">
                              <button
                                onClick={() => onOpenReplaceBarcode(c)}
                                className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-semibold"
                              >
                                Replace Barcode
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {detailTab === 'reviews' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/30 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{reviewsData.avgRating || '5.0'}</span>
                    <div className="flex text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={16} className={i < Math.round(reviewsData.avgRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">Based on {reviewsData.totalReviews || 0} verified reader reviews</p>
                </div>
              </div>

              {reviewsData.reviews.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No written reviews submitted for this title yet. Borrow and complete reading to share your review!
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-3">
                  {reviewsData.reviews.map((rev) => (
                    <div key={rev.id} className="pt-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{rev.memberName || 'Library Reader'}</span>
                          {rev.isVerifiedRead && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-700">Verified Read</span>
                          )}
                        </div>
                        <span className="text-slate-400 text-[10px]">{new Date(rev.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex text-amber-400">
                        {[...Array(rev.rating || 5)].map((_, i) => (
                          <Star key={i} size={12} className="fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      {rev.reviewTitle && <h5 className="font-bold text-slate-800 dark:text-slate-200">{rev.reviewTitle}</h5>}
                      {rev.reviewText && <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{rev.reviewText}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === 'barcode' && !isMember && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">Visual representation of barcode stickers for physical inventory tag scanning:</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {copies.map(c => (
                  <div key={c.id} className="p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white text-slate-900 space-y-2">
                    <div className="flex items-center justify-between border-b pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider">{activeTenant?.name || 'Library System'}</span>
                      <span className="text-[10px] font-bold text-slate-500">Copy #{c.copyNumber || 1}</span>
                    </div>
                    <p className="text-xs font-extrabold truncate">{book.title}</p>
                    
                    <div className="py-2 flex flex-col items-center">
                      <div className="h-10 w-full flex items-center justify-center gap-1 bg-slate-900 p-2 rounded">
                        <Barcode size={32} className="text-white" />
                      </div>
                      <span className="font-mono text-xs font-bold mt-1 text-slate-900">{c.barcode}</span>
                    </div>

                    <div className="text-[9px] text-slate-500 flex justify-between">
                      <span>ISBN: {book.isbn}</span>
                      <span>{c.rack || 'Floor 1'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          {isMember ? (
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={wishlistLoading}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                  isInWishlist
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-800'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-rose-500'
                }`}
              >
                <Heart size={14} className={isInWishlist ? 'fill-rose-500 text-rose-500' : ''} />
                {isInWishlist ? 'Saved in Wishlist' : 'Add to Wishlist'}
              </button>

              {book.isDigital && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('digital_library');
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-500 transition flex items-center gap-1.5 shadow-sm"
                >
                  <FileText size={14} /> Read Digital E-Book
                </button>
              )}

              {memberLoanForBook ? (
                (memberLoanForBook.renewCount >= 3) ? (
                  <span className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700">
                    Loan Cap Reached (3/3)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleRenew}
                    disabled={renewing}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={renewing ? 'animate-spin' : ''} />
                    {renewing ? 'Renewing...' : 'Renew Loan (+14d)'}
                  </button>
                )
              ) : isReservedByMember ? (
                <span className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 size={14} className="text-amber-600 dark:text-amber-400" /> Active Hold / Reserved
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReserve}
                    disabled={reserving}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 transition flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Clock size={14} />
                    {reserving
                      ? 'Placing Hold...'
                      : availableCopies > 0
                        ? 'Hold & Reserve for Pickup'
                        : 'Join Waitlist / Place Hold'}
                  </button>
                  {availableCopies > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 hidden sm:inline-flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-emerald-600" /> {availableCopies} in stock
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : <div />}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
