import React from 'react';
import { Truck, PackageCheck, Barcode, CheckCircle2, Clock, Plus, Layers, ArrowRight, BookOpen } from 'lucide-react';

/**
 * ErpReceivingTab
 * Single Responsibility: Goods Receiving & Intake overview, workflow triggers, and PO intake queue.
 */
export default function ErpReceivingTab({
  purchaseOrders = [],
  onOpenReceivingModal,
  onIntakePo
}) {
  const pendingPos = purchaseOrders.filter(
    (po) => !po.status || po.status.toLowerCase() !== 'fulfilled' && po.status.toLowerCase() !== 'received'
  );
  const receivedPos = purchaseOrders.filter(
    (po) => po.status && (po.status.toLowerCase() === 'fulfilled' || po.status.toLowerCase() === 'received')
  );

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white uppercase tracking-wider">
                Goods Receiving & Intake
              </h3>
              <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                Live Inventory Auto-Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Scan delivery receipts and automatically generate accession barcode copies in live library inventory.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenReceivingModal}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2 shadow-sm shadow-purple-500/25 transition-all self-start sm:self-auto cursor-pointer"
          >
            <Truck size={16} /> Intake Shipment
          </button>
        </div>

        {/* Feature Highlights / Workflow Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#0b1329]/80 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 shrink-0">
              <Layers size={16} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">1. Link Purchase Order</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Match incoming package against approved supplier orders and budget items.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#0b1329]/80 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 shrink-0">
              <Barcode size={16} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">2. Accession Barcodes</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Auto-generate accession numbers or scan custom barcode stickers on arrival.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#0b1329]/80 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
              <PackageCheck size={16} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">3. Live Catalog Injection</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Instantly marks physical book copy as available for member circulation.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Ready for Receiving / Intake */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              Orders Pending Shipment Intake
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select an approved order below to initiate intake and copy registration.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            {pendingPos.length} Pending
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">PO Number</th>
                <th className="px-5 py-3.5">Vendor / Publisher</th>
                <th className="px-5 py-3.5">Items Description</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingPos.length > 0 ? (
                pendingPos.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/80 dark:hover:bg-[#152243]/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-purple-600 dark:text-purple-400">
                      {po.poNumber}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {po.vendor}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 max-w-xs truncate" title={po.items}>
                      {po.items}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      ₹{Number(po.amount || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                        <Clock size={11} /> {po.status || 'Approved'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onIntakePo ? onIntakePo(po) : onOpenReceivingModal()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm shadow-purple-500/20 transition cursor-pointer"
                      >
                        <Truck size={13} /> Intake
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    <CheckCircle2 size={32} className="mx-auto mb-2 opacity-30 text-emerald-500" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">All purchase orders fulfilled</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      No purchase orders are currently awaiting goods intake.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
