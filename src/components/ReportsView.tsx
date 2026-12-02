import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { exportSalesToExcel, exportSalesToPdf } from '../lib/exportReports';
import {
  type BillingType,
  type Branch,
  type Client,
  formatBs,
  type SaleRecord,
  type SalesSummaryBreakdown,
  type StaffUser,
} from '../types/calaminas';

interface ReportsViewProps {
  user: StaffUser;
  clients: Client[];
  branches: Branch[];
  onPrintSale: (sale: SaleRecord) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  user,
  clients,
  branches,
  onPrintSale,
}) => {
  const isAccountant = user.role === 'CONTADOR';

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [clientId, setClientId] = useState('ALL');
  const [branchId, setBranchId] = useState('ALL');
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [billingType, setBillingType] = useState<'ALL' | BillingType>(
    isAccountant ? 'FACTURADA' : 'ALL'
  );
  const [search, setSearch] = useState('');

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [summary, setSummary] = useState<SalesSummaryBreakdown>({
    invoicedCount: 0,
    invoicedBaseTotal: 0,
    invoicedTax16Total: 0,
    invoicedTotal: 0,
  });
  const [loading, setLoading] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      if (clientId !== 'ALL') params.set('clientId', clientId);
      if (branchId !== 'ALL') params.set('branchId', branchId);
      if (paymentMethod !== 'ALL') params.set('paymentMethod', paymentMethod);
      if (search.trim()) params.set('search', search.trim());
      params.set('billingType', isAccountant ? 'FACTURADA' : billingType);

      const res = await apiFetch<{ sales: SaleRecord[]; summary: SalesSummaryBreakdown }>(
        `/api/reports/sales?${params.toString()}`
      );
      setSales(res.sales);
      setSummary(res.summary);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, clientId, branchId, paymentMethod, billingType, search, isAccountant]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadReport();
    }, 180);
    return () => clearTimeout(t);
  }, [loadReport]);

  const activeClientLabel = useMemo(() => {
    if (clientId === 'ALL') return 'Todos los clientes';
    return clients.find((c) => c.id === clientId)?.name || clientId;
  }, [clientId, clients]);

  const activeBranchLabel = useMemo(() => {
    if (branchId === 'ALL') return 'Todas las sucursales';
    return branches.find((b) => b.id === branchId)?.name || branchId;
  }, [branchId, branches]);

  const billingTypeLabel = isAccountant
    ? 'Solo Facturadas (+16%)'
    : billingType === 'FACTURADA'
    ? 'Solo Facturadas (+16%)'
    : billingType === 'NO_FACTURADA'
    ? 'Solo No Facturadas'
    : 'Todas (Facturadas y No Facturadas)';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#1d4ed8] dark:text-blue-400">
            {isAccountant
              ? 'REPORTES CONTABLES EXCLUSIVOS · SOLO FACTURAS (+16%)'
              : 'REPORTES DE VENTAS Y FACTURACIÓN ACERLIM'}
          </p>
          <h2 className="font-display italic font-extrabold text-2xl text-slate-900 dark:text-white uppercase">
            {isAccountant ? 'REPORTES CONTABLES DE FACTURACIÓN' : 'REPORTES Y EXPORTACIÓN EXCEL / PDF'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportSalesToExcel(sales, summary, {
                title: isAccountant
                  ? 'Reporte Contable de Ventas Facturadas'
                  : 'Reporte General de Ventas ACERLIM',
                generatedBy: user.fullName,
                isAccountant,
                fromDate,
                toDate,
                clientLabel: activeClientLabel,
                billingTypeLabel,
                branchLabel: activeBranchLabel,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-2xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportSalesToPdf(sales, summary, {
                title: isAccountant
                  ? 'Reporte Contable de Ventas Facturadas'
                  : 'Reporte General de Ventas ACERLIM',
                generatedBy: user.fullName,
                isAccountant,
                fromDate,
                toDate,
                clientLabel: activeClientLabel,
                billingTypeLabel,
                branchLabel: activeBranchLabel,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-2xs"
          >
            <FileText className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Security Banner for Accountant */}
      {isAccountant && (
        <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-4 py-3 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#1d4ed8] shrink-0" />
          <span>
            Perfil <strong>Contador</strong> activo: las consultas de servidor y exportaciones están
            restringidas exclusivamente a comprobantes <strong>FACTURADOS (+16%)</strong>.
          </span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-2xs space-y-3 no-print">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Filter className="w-3.5 h-3.5 text-[#1d4ed8]" />
            Parámetros del Reporte
          </span>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[#1d4ed8]" />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Desde Fecha
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Hasta Fecha
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Cliente
            </label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">Todos los clientes</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Tipo de Facturación
            </label>
            <select
              value={isAccountant ? 'FACTURADA' : billingType}
              disabled={isAccountant}
              onChange={(e) => setBillingType(e.target.value as 'ALL' | BillingType)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold disabled:opacity-70"
            >
              {!isAccountant && <option value="ALL">Todas las ventas</option>}
              <option value="FACTURADA">Facturadas (+16%)</option>
              {!isAccountant && <option value="NO_FACTURADA">No Facturadas</option>}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Sucursal
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            >
              <option value="ALL">Todas</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Búsqueda rápida
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Factura / NIT..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Role-Aware Summary Cards */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAccountant ? 'lg:grid-cols-4' : 'lg:grid-cols-5'} gap-3.5`}>
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
          <div className="text-[10px] font-bold uppercase text-[#1d4ed8] dark:text-blue-400">
            Ventas Facturadas ({summary.invoicedCount})
          </div>
          <div className="font-display font-extrabold text-xl text-[#1d4ed8] dark:text-blue-300 mt-1 font-mono-tabular">
            {formatBs(summary.invoicedTotal)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase text-slate-400">
            Base Neta Facturada
          </div>
          <div className="font-display font-extrabold text-xl text-slate-900 dark:text-white mt-1 font-mono-tabular">
            {formatBs(summary.invoicedBaseTotal)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
          <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
            Acumulado 16%
          </div>
          <div className="font-display font-extrabold text-xl text-amber-700 dark:text-amber-300 mt-1 font-mono-tabular">
            {formatBs(summary.invoicedTax16Total)}
          </div>
        </div>

        {isAccountant ? (
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-bold uppercase text-slate-400">
              Registros en Reporte
            </div>
            <div className="font-display font-extrabold text-xl text-slate-900 dark:text-white mt-1 font-mono-tabular">
              {sales.length} facturas
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                No Facturadas ({summary.nonInvoicedCount ?? 0})
              </div>
              <div className="font-display font-extrabold text-xl text-slate-800 dark:text-slate-100 mt-1 font-mono-tabular">
                {formatBs(summary.nonInvoicedTotal ?? 0)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                Total General ({summary.generalCount ?? 0})
              </div>
              <div className="font-display font-extrabold text-xl text-emerald-700 dark:text-emerald-300 mt-1 font-mono-tabular">
                {formatBs(summary.generalTotal ?? 0)}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Results Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
              <th className="py-3.5 px-4">Comprobante</th>
              <th className="py-3.5 px-3">Tipo</th>
              <th className="py-3.5 px-3">Cliente / NIT</th>
              <th className="py-3.5 px-3">Sucursal / Pago</th>
              <th className="py-3.5 px-3 text-right">Base (Bs)</th>
              <th className="py-3.5 px-3 text-right">+16% (Bs)</th>
              <th className="py-3.5 px-3 text-right">Total (Bs)</th>
              <th className="py-3.5 px-4 text-right no-print">Imprimir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sales.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  No existen registros para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              sales.map((s) => {
                const isInvoiced = (s.billingType || 'NO_FACTURADA') === 'FACTURADA';
                const base = typeof s.baseTotal === 'number' ? s.baseTotal : s.total;
                const tax16 = typeof s.invoiceTaxAmount === 'number' ? s.invoiceTaxAmount : 0;
                return (
                  <tr
                    key={s.id}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      s.status === 'ANULADA' ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {s.invoiceNumber}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono-tabular">
                        {new Date(s.createdAt).toLocaleString('es-BO')}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          isInvoiced
                            ? 'bg-blue-100 text-[#1d4ed8] dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {isInvoiced ? 'FACTURADA +16%' : 'NO FACTURADA'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {s.clientName}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono-tabular">
                        NIT: {s.clientNit}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-700 dark:text-slate-200">{s.branchName}</div>
                      <div className="text-[10px] font-bold text-slate-400">{s.paymentMethod}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular">{formatBs(base)}</td>
                    <td className="py-3 px-3 text-right font-mono-tabular text-amber-600 dark:text-amber-400 font-semibold">
                      {tax16 > 0 ? `+ ${formatBs(tax16)}` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular font-extrabold text-slate-900 dark:text-white">
                      {formatBs(s.total)}
                    </td>
                    <td className="py-3 px-4 text-right no-print">
                      <button
                        type="button"
                        onClick={() => onPrintSale(s)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#1d4ed8] cursor-pointer"
                        title="Imprimir comprobante"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
