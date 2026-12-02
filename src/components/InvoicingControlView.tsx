import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Printer,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { exportSalesToExcel, exportSalesToPdf } from '../lib/exportReports';
import {
  type Branch,
  type Client,
  formatBs,
  type SaleRecord,
  type SalesSummaryBreakdown,
  type StaffUser,
} from '../types/calaminas';

interface InvoicingControlViewProps {
  user: StaffUser;
  clients: Client[];
  branches: Branch[];
  initialSales: SaleRecord[];
  onPrintSale: (sale: SaleRecord) => void;
}

export const InvoicingControlView: React.FC<InvoicingControlViewProps> = ({
  user,
  clients,
  branches,
  initialSales,
  onPrintSale,
}) => {
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [clientId, setClientId] = useState('ALL');
  const [branchId, setBranchId] = useState('ALL');
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [sales, setSales] = useState<SaleRecord[]>(() =>
    initialSales.filter((s) => (s.billingType || 'NO_FACTURADA') === 'FACTURADA')
  );
  const [summary, setSummary] = useState<SalesSummaryBreakdown>(() => {
    const valid = initialSales.filter(
      (s) => s.status !== 'ANULADA' && (s.billingType || 'NO_FACTURADA') === 'FACTURADA'
    );
    return {
      invoicedCount: valid.length,
      invoicedBaseTotal: Number(
        valid.reduce((a, s) => a + (s.baseTotal ?? s.total), 0).toFixed(2)
      ),
      invoicedTax16Total: Number(
        valid.reduce((a, s) => a + (s.invoiceTaxAmount ?? 0), 0).toFixed(2)
      ),
      invoicedTotal: Number(valid.reduce((a, s) => a + s.total, 0).toFixed(2)),
    };
  });
  const [loading, setLoading] = useState(false);
  const [detailSale, setDetailSale] = useState<SaleRecord | null>(null);

  const loadInvoicedSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      if (clientId !== 'ALL') params.set('clientId', clientId);
      if (branchId !== 'ALL') params.set('branchId', branchId);
      if (paymentMethod !== 'ALL') params.set('paymentMethod', paymentMethod);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiFetch<{ sales: SaleRecord[]; summary: SalesSummaryBreakdown }>(
        `/api/sales/invoiced?${params.toString()}`
      );
      setSales(res.sales);
      setSummary(res.summary);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, clientId, branchId, paymentMethod, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInvoicedSales();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadInvoicedSales]);

  const activeClientName = useMemo(() => {
    if (clientId === 'ALL') return 'Todos los clientes';
    return clients.find((c) => c.id === clientId)?.name || clientId;
  }, [clientId, clients]);

  const isAccountant = user.role === 'CONTADOR';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#1d4ed8] dark:text-blue-400">
            MÓDULO CONTABLE · CONTROL EXCLUSIVO DE FACTURACIÓN (+16%)
          </p>
          <h2 className="font-display italic font-extrabold text-2xl text-slate-900 dark:text-white uppercase">
            CONTROL DE VENTAS FACTURADAS ({sales.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isAccountant
              ? 'Vista exclusiva para Contabilidad: solo se muestran operaciones con factura e incremento del 16%.'
              : 'Consulta, filtra y audita únicamente las operaciones emitidas con factura (+16%).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportSalesToExcel(sales, summary, {
                title: 'Control de Ventas Facturadas (+16%)',
                generatedBy: user.fullName,
                isAccountant: true,
                fromDate,
                toDate,
                clientLabel: activeClientName,
                billingTypeLabel: 'SOLO FACTURADAS (+16%)',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-2xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportSalesToPdf(sales, summary, {
                title: 'Control de Ventas Facturadas (+16%)',
                generatedBy: user.fullName,
                isAccountant: true,
                fromDate,
                toDate,
                clientLabel: activeClientName,
                billingTypeLabel: 'SOLO FACTURADAS (+16%)',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-2xs"
          >
            <FileText className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* 4 Invoiced KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Cantidad de Facturas
          </div>
          <div className="font-display font-extrabold text-2xl text-slate-900 dark:text-white mt-1 tabular-nums">
            {summary.invoicedCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Comprobantes válidos filtrados</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Base Imponible Neta
          </div>
          <div className="font-display font-extrabold text-2xl text-slate-900 dark:text-white mt-1 font-mono-tabular">
            {formatBs(summary.invoicedBaseTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Precio original sin recargo 16%</div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Acumulado Incremento 16%
          </div>
          <div className="font-display font-extrabold text-2xl text-amber-700 dark:text-amber-300 mt-1 font-mono-tabular">
            {formatBs(summary.invoicedTax16Total)}
          </div>
          <div className="text-[11px] text-amber-700/75 dark:text-amber-400/75 mt-0.5">
            Recargo tributario automático
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 shadow-2xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1d4ed8] dark:text-blue-400">
            Total Ventas Facturadas
          </div>
          <div className="font-display font-extrabold text-2xl text-[#1d4ed8] dark:text-blue-300 mt-1 font-mono-tabular">
            {formatBs(summary.invoicedTotal)}
          </div>
          <div className="text-[11px] text-blue-700/75 dark:text-blue-300/75 mt-0.5">
            Base + 16% facturado
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Filter className="w-3.5 h-3.5 text-[#1d4ed8]" />
          <span>Filtros de Facturación (Exclusivo Ventas Facturadas)</span>
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1d4ed8] ml-auto" />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar N° factura, cliente, NIT o producto..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Fecha desde"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Fecha hasta"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular"
          />

          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="ALL">Todos los clientes</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="ALL">Todas las sucursales</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] font-bold uppercase text-slate-400">Pago:</span>
            {['ALL', 'EFECTIVO', 'QR_BNB', 'MIXTO', 'CREDITO'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                  paymentMethod === m
                    ? 'bg-[#1d4ed8] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m === 'ALL' ? 'Todos' : m.replace('_', ' ')}
              </button>
            ))}
          </div>

          {(search || fromDate || toDate || clientId !== 'ALL' || branchId !== 'ALL' || paymentMethod !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFromDate('');
                setToDate('');
                setClientId('ALL');
                setBranchId('ALL');
                setPaymentMethod('ALL');
              }}
              className="text-[11px] font-bold text-[#1d4ed8] hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Table of Invoiced Sales Only */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
              <th className="py-3.5 px-4">N° Factura / Fecha</th>
              <th className="py-3.5 px-3">Cliente / NIT</th>
              <th className="py-3.5 px-3">Detalle Calaminas</th>
              <th className="py-3.5 px-3">Sucursal / Pago</th>
              <th className="py-3.5 px-3 text-right">Base (Bs)</th>
              <th className="py-3.5 px-3 text-right">+16% (Bs)</th>
              <th className="py-3.5 px-3 text-right">Total Facturado</th>
              <th className="py-3.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sales.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  No se encontraron ventas facturadas con los filtros aplicados.
                </td>
              </tr>
            ) : (
              sales.map((s) => {
                const base = typeof s.baseTotal === 'number' ? s.baseTotal : s.total;
                const tax16 = typeof s.invoiceTaxAmount === 'number' ? s.invoiceTaxAmount : 0;
                return (
                  <tr
                    key={s.id}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      s.status === 'ANULADA' ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                          {s.invoiceNumber}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono-tabular mt-0.5">
                        {new Date(s.createdAt).toLocaleString('es-BO')}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{s.clientName}</div>
                      <div className="text-[11px] text-slate-500 font-mono-tabular">
                        NIT/CI: {s.clientNit}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-0.5">
                        {s.items.slice(0, 2).map((it, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-[11px]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: it.colorHex }}
                            />
                            <span className="text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                              {it.quantity}× {it.productName} ({it.colorName})
                            </span>
                          </div>
                        ))}
                        {s.items.length > 2 && (
                          <span className="text-[10px] text-[#1d4ed8] font-semibold">
                            +{s.items.length - 2} ítems adicionales
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-700 dark:text-slate-200">
                        {s.branchName}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {s.paymentMethod}
                        {s.qrTransaction?.voucherId ? ` · ${s.qrTransaction.voucherId}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular text-slate-600 dark:text-slate-300">
                      {formatBs(base)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular font-bold text-amber-600 dark:text-amber-400">
                      + {formatBs(tax16)}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="font-mono-tabular font-extrabold text-[#1d4ed8] dark:text-blue-400">
                        {formatBs(s.total)}
                      </div>
                      {s.status === 'ANULADA' && (
                        <span className="text-[10px] font-bold text-red-600 uppercase">ANULADA</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailSale(s)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#1d4ed8] cursor-pointer"
                          title="Ver detalle completo de factura"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintSale(s)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#1d4ed8] cursor-pointer"
                          title="Imprimir factura"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Invoice Detail Modal */}
      {detailSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-[#0f172a] text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  DETALLE DE VENTA FACTURADA (+16%)
                </div>
                <h3 className="font-display italic font-extrabold text-lg uppercase">
                  {detailSale.invoiceNumber} · {detailSale.clientName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailSale(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Fecha</div>
                  <div className="font-mono-tabular font-semibold mt-0.5">
                    {new Date(detailSale.createdAt).toLocaleString('es-BO')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">NIT / CI</div>
                  <div className="font-mono-tabular font-bold mt-0.5">{detailSale.clientNit}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Sucursal</div>
                  <div className="font-semibold mt-0.5">{detailSale.branchName}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Método Pago</div>
                  <div className="font-bold text-[#1d4ed8] dark:text-blue-400 mt-0.5">
                    {detailSale.paymentMethod}
                  </div>
                </div>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase text-slate-400">
                    <th className="py-2 text-left">Producto / Color / Cal.</th>
                    <th className="py-2 text-right">Largo</th>
                    <th className="py-2 text-right">Cant.</th>
                    <th className="py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detailSale.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {it.productName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-slate-300"
                            style={{ backgroundColor: it.colorHex }}
                          />
                          <span>
                            {it.colorName} · Cal. {it.gauge}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular">
                        {it.lengthMeters.toFixed(2)} m
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular font-bold">
                        {it.quantity}
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular font-bold">
                        {formatBs(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Base Imponible:</span>
                  <strong className="font-mono-tabular">
                    {formatBs(detailSale.baseTotal ?? detailSale.total)}
                  </strong>
                </div>
                <div className="flex justify-between text-amber-700 dark:text-amber-400">
                  <span>Incremento Facturación (+16%):</span>
                  <strong className="font-mono-tabular">
                    + {formatBs(detailSale.invoiceTaxAmount ?? 0)}
                  </strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-blue-200 dark:border-blue-800 text-base font-extrabold text-[#1d4ed8] dark:text-blue-300">
                  <span>TOTAL FACTURADO:</span>
                  <span className="font-mono-tabular">{formatBs(detailSale.total)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onPrintSale(detailSale)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1d4ed8] text-white font-bold uppercase tracking-wider cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Factura</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
