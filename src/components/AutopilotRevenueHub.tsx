import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Repeat,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  TrendingUp,
  Zap,
  MessageSquare,
  Film,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export interface AutopilotDayPlan {
  dayNumber: number;
  angle: string;
  hook: string;
  videoPrompt: string;
  socialCaption: string;
  ctaLine: string;
}

export interface AutopilotDmScript {
  title: string;
  message: string;
}

export interface AutopilotCampaignResult {
  strategySummary: string;
  days: AutopilotDayPlan[];
  dmScripts: AutopilotDmScript[];
  growthActions: string[];
}

interface MonthlyPlan {
  id: string;
  name: string;
  audience: string;
  priceUsd: number;
  tokensMonthly: number;
  features: string[];
  highlighted?: boolean;
}

const MONTHLY_RECURRING_PLANS: MonthlyPlan[] = [
  {
    id: 'monthly-starter',
    name: 'Starter Mensual',
    audience: 'Para creadores que inician',
    priceUsd: 9.99,
    tokensMonthly: 150000,
    features: [
      '150,000 tokens renovados automáticamente cada mes',
      'Exportación .MP4 y .MP3 con transiciones personalizadas',
      'Acceso directo a comunidad Whop (@saulmente)',
    ],
  },
  {
    id: 'monthly-pro',
    name: 'Creator Pro Automático',
    audience: 'Para negocios en crecimiento',
    priceUsd: 24.99,
    tokensMonthly: 500000,
    highlighted: true,
    features: [
      '500,000 tokens mensuales automáticos',
      'Transcripción IA de videos y regeneración 3D prioritaria',
      'Guiones virales ilimitados con Gemini Helium',
      'Soporte prioritario en comunidad Whop (@saulmente)',
    ],
  },
  {
    id: 'monthly-agency',
    name: 'Agencia VIP Ilimitada',
    audience: 'Para marcas y agencias',
    priceUsd: 49.99,
    tokensMonthly: 1500000,
    features: [
      '1,500,000 tokens mensuales para múltiples clientes',
      'Producción multi-escena 3D de larga duración',
      'Derechos comerciales completos para vender videos',
    ],
  },
];

interface AutopilotRevenueHubProps {
  whopUrl: string;
  maskedPayPalEmail: string;
  userEmail?: string | null;
  subscribersCount: number;
  onLaunchVideoFromPrompt: (promptText: string, hookTitle?: string) => void;
  onOpenOneTimeTokensModal: () => void;
}

export const AutopilotRevenueHub: React.FC<AutopilotRevenueHubProps> = ({
  whopUrl,
  maskedPayPalEmail,
  userEmail,
  subscribersCount,
  onLaunchVideoFromPrompt,
  onOpenOneTimeTokensModal,
}) => {
  const [nicheInput, setNicheInput] = useState(
    'Videos 3D virales con Inteligencia Artificial para emprendedores y negocios digitales'
  );
  const [offerInput, setOfferInput] = useState('Membresía Mensual Creator Pro + Comunidad Whop');
  const [selectedPlanPrice, setSelectedPlanPrice] = useState('$24.99/mes');
  const [isGeneratingCampaign, setIsGeneratingCampaign] = useState(false);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [campaignResult, setCampaignResult] = useState<AutopilotCampaignResult | null>(null);

  // Interactive MRR Calculator sliders
  const [starterCount, setStarterCount] = useState(25);
  const [proCount, setProCount] = useState(15);
  const [agencyCount, setAgencyCount] = useState(5);

  // Copy states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const referralCode = useMemo(() => {
    if (userEmail) {
      return userEmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) || 'saulmente';
    }
    return 'saulmente';
  }, [userEmail]);

  const appShareUrl = useMemo(() => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
    }
    return whopUrl;
  }, [referralCode, whopUrl]);

  const monthlyRecurringRevenue = useMemo(() => {
    return starterCount * 9.99 + proCount * 24.99 + agencyCount * 49.99;
  }, [starterCount, proCount, agencyCount]);

  const annualRecurringRevenue = monthlyRecurringRevenue * 12;

  const handleCopyText = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2500);
  };

  const buildRecurringPayPalUrl = (plan: MonthlyPlan) => {
    const qs = new URLSearchParams({
      plan: plan.id,
      name: `${plan.name} · Estudio IA 3D`,
      amount: plan.priceUsd.toFixed(2),
      tokens: String(plan.tokensMonthly),
      ref: referralCode,
    });
    return `/api/paypal/subscribe?${qs.toString()}`;
  };

  const handleGenerateAutopilotCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGeneratingCampaign) return;
    setIsGeneratingCampaign(true);
    setCampaignError(null);
    try {
      const resp = await fetch('/api/ai/autopilot-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: nicheInput,
          offerName: offerInput,
          monthlyPrice: selectedPlanPrice,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'No se pudo generar la campaña automatizada.');
      }
      setCampaignResult({
        strategySummary: data.strategySummary || '',
        days: Array.isArray(data.days) ? data.days : [],
        dmScripts: Array.isArray(data.dmScripts) ? data.dmScripts : [],
        growthActions: Array.isArray(data.growthActions) ? data.growthActions : [],
      });
    } catch (err: any) {
      setCampaignError(err?.message || 'Ocurrió un error al conectar con Gemini IA.');
    } finally {
      setIsGeneratingCampaign(false);
    }
  };

  const readyViralPromoPost = `🚀 Crea videos 3D virales y transcribe escenas con Inteligencia Artificial en 1 clic.\n🎁 Entra gratis hoy y reclama +62,500 tokens de bienvenida:\n👉 App: ${appShareUrl}\n👉 Comunidad VIP: ${whopUrl}`;

  return (
    <div className="space-y-8">
      {/* Top Overview Banner */}
      <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
              <span>Motor IA actualizado (Gemini Helium + Gemini 4 Live)</span>
              <span aria-hidden="true">·</span>
              <span>Cobros Recurrentes PayPal sin variables</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Piloto Automático de Ingresos Recurrentes
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Convierte visitas en pagos mensuales automáticos con PayPal, capta suscriptores gratis hacia{' '}
              <span className="font-mono text-cyan-300">whop.com/@saulmente</span> y genera tu campaña viral de 7 días con IA en 1 clic.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenOneTimeTokensModal}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver Paquetes de Pago Único
            </button>
            <a
              href={whopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Abrir Mi Whop</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Clean 4-Column Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Cuenta PayPal Protegida</div>
            <div className="text-sm font-mono font-bold text-emerald-400 mt-1 truncate">
              {maskedPayPalEmail}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Modo LIVE · Sin API keys</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Modelo de Cobro Nuevo</div>
            <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
              <Repeat className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Mensual Automático</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Renovación PayPal mes a mes</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Suscriptores Registrados</div>
            <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
              {subscribersCount}
            </div>
            <div className="text-[11px] text-slate-400">Conectados a Whop @saulmente</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Meta Mensual Estimada</div>
            <div className="text-lg font-mono font-bold text-cyan-400 tabular-nums mt-0.5">
              ${monthlyRecurringRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-400">
              ${annualRecurringRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })} USD / año
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Automatic Monthly Recurring PayPal Plans */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              01. Suscripciones Mensuales Automáticas (PayPal Recurrente)
            </h3>
            <p className="text-sm text-slate-600">
              En lugar de cobrar solo una vez, cada botón activa un cobro automático mensual en tu cuenta PayPal sin necesidad de claves API.
            </p>
          </div>
          <span className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 shrink-0">
            <ShieldCheck className="w-4 h-4" />
            <span>Correo oculto vía servidor</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {MONTHLY_RECURRING_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col justify-between border transition-colors ${
                plan.highlighted
                  ? 'bg-slate-950 text-white border-cyan-500'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <div
                    className={`text-xs font-medium ${
                      plan.highlighted ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    {plan.audience}
                  </div>
                  <h4 className="text-lg font-bold mt-0.5">{plan.name}</h4>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-mono font-extrabold tabular-nums">
                    ${plan.priceUsd.toFixed(2)}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      plan.highlighted ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    USD / mes automático
                  </span>
                </div>

                <div
                  className={`text-xs font-mono font-semibold pb-3 border-b ${
                    plan.highlighted
                      ? 'text-emerald-400 border-slate-800'
                      : 'text-indigo-700 border-slate-100'
                  }`}
                >
                  +{plan.tokensMonthly.toLocaleString('en-US')} tokens cada mes
                </div>

                <ul className="space-y-2 text-xs">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.highlighted ? 'text-cyan-400' : 'text-emerald-600'
                        }`}
                      />
                      <span className={plan.highlighted ? 'text-slate-200' : 'text-slate-600'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 space-y-2">
                <a
                  href={buildRecurringPayPalUrl(plan)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                    plan.highlighted
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>Activar Cobro Mensual (${plan.priceUsd.toFixed(2)}/mes)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const directUrl = `${window.location.origin}${buildRecurringPayPalUrl(plan)}`;
                    handleCopyText(`plan-link-${plan.id}`, directUrl);
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                    plan.highlighted
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {copiedKey === `plan-link-${plan.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Enlace de cobro copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar enlace directo de pago</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: Viral Referral Engine + MRR Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Viral Link & Instant Promo Copy */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-fuchsia-600" />
              <span>02. Embudo Viral de Referidos (Tráfico 24/7)</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Comparte este enlace en tu biografía de TikTok, Instagram, YouTube y WhatsApp. Cada visitante que entra recibe <strong>+62,500 tokens gratis</strong>, se registra en tu Whop y ve las membresías mensuales automáticas.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Tu enlace viral personal de la app
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={appShareUrl}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopyText('ref-url', appShareUrl)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'ref-url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'ref-url' ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Mensaje listo para pegar en TikTok, Reels y WhatsApp
              </label>
              <textarea
                readOnly
                rows={4}
                value={readyViralPromoPost}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 resize-none outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText('promo-post', readyViralPromoPost)}
                className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'promo-post' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'promo-post' ? 'Texto Copiado' : 'Copiar Texto Promocional'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(readyViralPromoPost)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Enviar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* MRR Projection Calculator */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>03. Calculadora de Ingresos Mensuales Automáticos</span>
            </h3>
            <p className="text-xs text-slate-600">
              Mueve los controles para ver cuánto cobra automáticamente tu cuenta PayPal cada mes según tus suscriptores activos.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Suscriptores Starter ($9.99/mes)</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {starterCount} clientes · ${(starterCount * 9.99).toFixed(2)}/mes
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={starterCount}
                onChange={(e) => setStarterCount(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Suscriptores Creator Pro ($24.99/mes)</span>
                <span className="font-mono font-bold text-fuchsia-700 tabular-nums">
                  {proCount} clientes · ${(proCount * 24.99).toFixed(2)}/mes
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={150}
                value={proCount}
                onChange={(e) => setProCount(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-fuchsia-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Clientes Agencia VIP ($49.99/mes)</span>
                <span className="font-mono font-bold text-cyan-700 tabular-nums">
                  {agencyCount} clientes · ${(agencyCount * 49.99).toFixed(2)}/mes
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={agencyCount}
                onChange={(e) => setAgencyCount(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Ingreso mensual automático (MRR)</div>
              <div className="text-2xl font-mono font-extrabold text-emerald-600 tabular-nums">
                ${monthlyRecurringRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Proyección anual</div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums">
                ${annualRecurringRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })} USD/año
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: AI 7-Day Automated Sales & Viral Content Generator (Gemini Helium) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-fuchsia-600" />
              <span>04. Generador IA de Campaña de Ventas en Piloto Automático (7 Días)</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Impulsado por <strong>Gemini Helium</strong>. Crea 7 ideas de videos virales, subtítulos, mensajes de cierre y convierte cualquier día en un video real en 1 clic.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerateAutopilotCampaign} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Nicho o tipo de clientes que quieres atraer
            </label>
            <input
              type="text"
              value={nicheInput}
              onChange={(e) => setNicheInput(e.target.value)}
              placeholder="Ej. Emprendedores que venden por TikTok y WhatsApp"
              className="w-full bg-slate-50 border border-slate-200 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-semibold text-slate-700">Oferta principal</label>
            <input
              type="text"
              value={offerInput}
              onChange={(e) => setOfferInput(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-slate-700">Precio mensual</label>
            <select
              value={selectedPlanPrice}
              onChange={(e) => setSelectedPlanPrice(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900 outline-none"
            >
              <option value="$9.99/mes">$9.99/mes</option>
              <option value="$24.99/mes">$24.99/mes</option>
              <option value="$49.99/mes">$49.99/mes</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isGeneratingCampaign}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              {isGeneratingCampaign ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creando...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Generar 7 Días IA</span>
                </>
              )}
            </button>
          </div>
        </form>

        {campaignError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{campaignError}</span>
          </div>
        )}

        {campaignResult ? (
          <div className="space-y-6 pt-2">
            {campaignResult.strategySummary && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Estrategia recomendada: </strong>
                {campaignResult.strategySummary}
              </div>
            )}

            {/* 7 Days Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaignResult.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-fuchsia-700">
                        Día {day.dayNumber} · {day.angle}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{day.hook}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{day.socialCaption}</p>
                    <div className="text-[11px] font-medium text-emerald-700">{day.ctaLine}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onLaunchVideoFromPrompt(day.videoPrompt, day.hook)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Crear Video de este Día (1 Clic)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `day-cap-${day.dayNumber}`,
                          `${day.hook}\n\n${day.socialCaption}\n\n${day.ctaLine}\n👉 ${appShareUrl}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === `day-cap-${day.dayNumber}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === `day-cap-${day.dayNumber}` ? 'Copiado' : 'Copiar Post'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* DM Closing Scripts + Automated Growth Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {campaignResult.dmScripts.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Mensajes de Cierre Automático (WhatsApp / DM)
                  </h4>
                  <div className="space-y-2.5">
                    {campaignResult.dmScripts.map((dm, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{dm.title}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(`dm-${idx}`, dm.message)}
                            className="text-[11px] font-semibold text-fuchsia-700 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === `dm-${idx}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === `dm-${idx}` ? 'Copiado' : 'Copiar'}</span>
                          </button>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{dm.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {campaignResult.growthActions.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Acciones Recomendadas para Escalar Automáticamente
                  </h4>
                  <ul className="space-y-2">
                    {campaignResult.growthActions.map((act, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 flex items-start gap-2"
                      >
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Aún no has generado tu plan de 7 días.
            </p>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              Escribe tu nicho arriba y haz clic en <strong>Generar 7 Días IA</strong> para recibir 7 videos listos para producir en 1 clic, textos para redes y mensajes de cierre por WhatsApp.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
