import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Download,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { apiFetch, setInMemoryToken } from '../lib/api';
import type { StaffUser } from '../types/calaminas';
import { BrandLogo } from './BrandLogo';
import { ColorPaletteModal } from './ColorPaletteModal';

interface LoginViewProps {
  requiresInitialSetup: boolean;
  contadorClaimed?: boolean;
  onAuthenticated: (user: StaffUser) => void;
}

const SHOW_LARAVEL_EXPORT_BUTTON = false;

export const LoginView: React.FC<LoginViewProps> = ({
  requiresInitialSetup,
  contadorClaimed = false,
  onAuthenticated,
}) => {
  const [setupMode, setSetupMode] = useState(requiresInitialSetup);
  const [loginProfile, setLoginProfile] = useState<'OPERATIONAL' | 'CONTADOR'>('OPERATIONAL');
  const [username, setUsername] = useState('admin');
  const [fullName, setFullName] = useState('Administrador Sistema');
  const [password, setPassword] = useState('');
  const [contadorPassword, setContadorPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    setSetupMode(requiresInitialSetup);
  }, [requiresInitialSetup]);

  const selectLoginProfile = (profile: 'OPERATIONAL' | 'CONTADOR') => {
    setLoginProfile(profile);
    setError(null);
    if (profile === 'CONTADOR') {
      setUsername('conta1');
    } else if (username === 'conta1' || username === 'contador') {
      setUsername('admin');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = setupMode ? '/api/auth/setup-admin' : '/api/auth/login';
      const body = setupMode
        ? {
            username,
            fullName,
            password,
            contadorPassword: contadorPassword.trim() || undefined,
            rememberMe,
          }
        : { username, password, rememberMe };

      const res = await apiFetch<{ token: string; user: StaffUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setInMemoryToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full login-diagonal-bg flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[1080px] rounded-3xl overflow-hidden shadow-[0_28px_70px_-15px_rgba(11,19,36,0.30)] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* Top ACERLIM Blue / Gold / Steel Strip */}
        <div className="industrial-top-strip w-full" />

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Brand & Calamina Lines Panel (Deep Navy to Cobalt Blue + Gold accent) */}
          <div
            className="lg:col-span-6 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 92% 92%, rgba(29, 78, 216, 0.82) 0%, rgba(234, 179, 8, 0.16) 42%, rgba(11, 19, 36, 1) 76%), #0b1324',
            }}
          >
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-amber-400 mb-3">
                FÁBRICA &amp; LAMINADORA DE TECHOS METÁLICOS
              </p>

              <BrandLogo className="max-w-[270px] mb-5" />

              <p className="text-sm text-slate-200 leading-relaxed max-w-md mb-7">
                Sistema integral <strong className="text-white">ACERLIM · Cubriendo tu Hogar</strong>{' '}
                para venta de calaminas a medida, control de bobinas y colores RAL, corte en roladora,
                facturación (+16%) y reportes contables.
              </p>

              {/* 4 Product Line Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-white/[0.05] border border-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-blue-500/20 text-blue-300">
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-mono-tabular tracking-wider text-slate-400 uppercase">
                      RAL / ZINC
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xs tracking-wide uppercase text-white">
                    CALAMINA ONDULADA
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Sinusoidal 11 Ondas · Ancho 0.80m
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                    Calibres 24 · 26 · 28 · 30 · 32
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.05] border border-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-sky-500/20 text-sky-300">
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-mono-tabular tracking-wider text-slate-400 uppercase">
                      T101 / PUR
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xs tracking-wide uppercase text-white">
                    TRAPEZOIDAL &amp; TÉRMICA
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Prepintada RAL · Policarbonato · Panel PUR
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                    Rojo Teja · Azul · Naranja · Traslúcida
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.05] border border-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-500/20 text-amber-300">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-mono-tabular tracking-wider text-slate-400 uppercase">
                      COLONIAL
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xs tracking-wide uppercase text-white">
                    TEJA ESPAÑOLA METÁLICA
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Estampado Paso 35cm · Mate/Brillo
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                    Terracota · Café · Negro Mate · Vino
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.05] border border-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-300">
                      <Wrench className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-mono-tabular tracking-wider text-slate-400 uppercase">
                      A MEDIDA
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xs tracking-wide uppercase text-white">
                    CUMBRERAS &amp; PERFILES C
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Canaletas · Botaguas · Costaneras
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                    Facturación +16% · Reportes Excel/PDF
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom summary bar */}
            <div className="mt-8 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold tracking-wider uppercase text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5 text-amber-400" />
                13 COLORES RAL &amp; CORTE EXACTO
              </span>
            </div>
          </div>

          {/* Right White Login Panel */}
          <div className="lg:col-span-6 p-8 sm:p-11 flex flex-col justify-center bg-white dark:bg-slate-900">
            <div className="max-w-md w-full mx-auto">
              <h2 className="font-display italic font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white uppercase">
                {setupMode ? 'CONFIGURACIÓN INICIAL' : 'ACCESO AL SISTEMA'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-5">
                {setupMode
                  ? 'Crea la clave maestra del Administrador y opcionalmente la del Contador para comenzar a operar.'
                  : 'Selecciona tu perfil e ingresa tus credenciales para operar en planta, mostrador o contabilidad.'}
              </p>

              {/* Profile Selector (Admin/Ventas vs Contador) */}
              {!setupMode && (
                <div className="grid grid-cols-2 gap-2.5 mb-5">
                  <button
                    type="button"
                    onClick={() => selectLoginProfile('OPERATIONAL')}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                      loginProfile === 'OPERATIONAL'
                        ? 'border-[#1d4ed8] bg-blue-50 dark:bg-blue-950/40 text-[#1d4ed8] dark:text-blue-300 ring-1 ring-[#1d4ed8]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-[11px] font-bold uppercase leading-tight">
                        Admin / Ventas
                      </div>
                      <div className="text-[10px] opacity-75">Planta &amp; Mostrador</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectLoginProfile('CONTADOR')}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                      loginProfile === 'CONTADOR'
                        ? 'border-[#1d4ed8] bg-blue-50 dark:bg-blue-950/40 text-[#1d4ed8] dark:text-blue-300 ring-1 ring-[#1d4ed8]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Calculator className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-[11px] font-bold uppercase leading-tight">
                        Contador
                      </div>
                      <div className="text-[10px] opacity-75">Solo Facturadas</div>
                    </div>
                  </button>
                </div>
              )}

              {!setupMode && loginProfile === 'CONTADOR' && (
                <div className="mb-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-3 text-xs text-blue-900 dark:text-blue-200">
                  <p className="font-bold">Acceso exclusivo de Contabilidad (conta1)</p>
                  <p className="mt-0.5 opacity-90">
                    {contadorClaimed
                      ? 'Visualiza únicamente ventas facturadas, facturas y reportes contables.'
                      : 'Cuenta aún sin clave asignada. El Administrador puede definirla en Equipo / Staff.'}
                  </p>
                </div>
              )}

              {requiresInitialSetup && (
                <div className="mb-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Primer arranque detectado</p>
                    <p className="mt-0.5 opacity-90">
                      Define la contraseña del operador administrador (mínimo 6 caracteres) para
                      asegurar el sistema.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    {loginProfile === 'CONTADOR' ? 'USUARIO CONTADOR' : 'USUARIO OPERADOR / ADMIN'}
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={loginProfile === 'CONTADOR' ? 'conta1' : 'Ej. admin'}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#1d4ed8] transition-all"
                  />
                </div>

                {setupMode && (
                  <div>
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                      NOMBRE COMPLETO DEL OPERADOR
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Administrador Sistema"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#1d4ed8] transition-all"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    {setupMode ? 'CREAR CLAVE ADMIN (MÍN. 6 CARACT.)' : 'CLAVE DE ACCESO'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={setupMode ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#1d4ed8] transition-all"
                  />
                </div>

                {setupMode && (
                  <div>
                    <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                      CLAVE INICIAL PARA CONTADOR (conta1, OPCIONAL)
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={contadorPassword}
                      onChange={(e) => setContadorPassword(e.target.value)}
                      placeholder="Dejar vacío o definir mín. 6 caracteres"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#1d4ed8] transition-all"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#1d4ed8] focus:ring-[#1d4ed8]"
                    />
                    MANTENER SESIÓN
                  </label>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1d4ed8]" />
                    ACCESO SEGURO
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-60 text-white font-display font-bold text-xs tracking-wider uppercase py-3.5 px-5 flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {loading
                      ? 'VALIDANDO ACCESO...'
                      : setupMode
                      ? 'ACTIVAR ADMIN E INGRESAR'
                      : loginProfile === 'CONTADOR'
                      ? 'INGRESAR COMO CONTADOR'
                      : 'INGRESAR AL SISTEMA'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {!requiresInitialSetup && setupMode && (
                <button
                  type="button"
                  onClick={() => setSetupMode(false)}
                  className="mt-3 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                >
                  Volver al inicio de sesión
                </button>
              )}

              {/* Secondary Buttons */}
              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                {SHOW_LARAVEL_EXPORT_BUTTON && (
                  <a
                    href="/api/export/laravel-zip"
                    download="acerlim-laravel-11.zip"
                    className="w-full rounded-xl bg-[#0b1324] hover:bg-[#16223d] text-white font-display font-bold text-[11px] tracking-wider uppercase py-3 px-4 flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-amber-400" />
                    <span>DESCARGAR PROYECTO COMPLETO LARAVEL 11 (.ZIP)</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-display font-bold text-[11px] tracking-wider uppercase py-2.5 px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-[#1d4ed8]" />
                  <span>EXPLORAR DISEÑOS Y COLORES DE CALAMINAS</span>
                </button>

                <p className="text-center text-[11px] font-bold tracking-widest uppercase text-slate-400 pt-1">
                  ACERLIM FÁBRICA ·{' '}
                  <span className="text-[#1d4ed8] dark:text-blue-400">CUBRIENDO TU HOGAR</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ColorPaletteModal open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
