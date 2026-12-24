import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Flame,
  FolderGit2,
  GitBranch,
  Layers,
  Network,
  Shield,
  Zap,
} from 'lucide-react';
import {
  ECOMMERCE_PRESET,
  simulateGraphCascade,
  type FailureType,
} from './engine';

export type LandingThemeId = 'espresso' | 'carbon' | 'paper';

export interface LandingThemeOption {
  id: LandingThemeId;
  label: string;
  swatch: string;
  isDark: boolean;
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  accentSoft: string;
  accentBorder: string;
  accentInk: string;
}

interface LandingPageProps {
  theme: LandingThemeOption;
  themes: LandingThemeOption[];
  onSelectTheme: (id: LandingThemeId) => void;
  onLaunchApp: (action?: 'demo' | 'source' | 'explore') => void;
}

const HERO_TARGETS = [
  { id: 'inventory-db', label: 'Inventory DB', role: 'PostgreSQL' },
  { id: 'auth-service', label: 'Auth Service', role: 'gRPC Core' },
  { id: 'payment-gw', label: 'Payment Gateway', role: 'External' },
  { id: 'search-index', label: 'Search Index', role: 'Soft Dep' },
];

const HERO_STAGE_NODES: Array<{
  id: string;
  label: string;
  tier: string;
  x: number;
  y: number;
}> = [
  { id: 'edge-cdn', label: 'Edge CDN', tier: 'Edge', x: 50, y: 12 },
  { id: 'api-gateway', label: 'API Gateway', tier: 'Ingress', x: 50, y: 31 },
  { id: 'auth-service', label: 'Auth Service', tier: 'Core', x: 20, y: 54 },
  { id: 'catalog-api', label: 'Catalog API', tier: 'Domain', x: 50, y: 54 },
  { id: 'checkout-api', label: 'Checkout API', tier: 'Domain', x: 80, y: 54 },
  { id: 'search-index', label: 'Search Index', tier: 'Soft', x: 22, y: 80 },
  { id: 'inventory-db', label: 'Inventory DB', tier: 'Data', x: 52, y: 80 },
  { id: 'payment-gw', label: 'Payment GW', tier: 'External', x: 82, y: 80 },
];

const HERO_STAGE_EDGES: Array<{ source: string; target: string; type: 'hard' | 'soft' }> = [
  { source: 'edge-cdn', target: 'api-gateway', type: 'hard' },
  { source: 'api-gateway', target: 'auth-service', type: 'hard' },
  { source: 'api-gateway', target: 'catalog-api', type: 'hard' },
  { source: 'api-gateway', target: 'checkout-api', type: 'hard' },
  { source: 'catalog-api', target: 'search-index', type: 'soft' },
  { source: 'catalog-api', target: 'inventory-db', type: 'hard' },
  { source: 'checkout-api', target: 'auth-service', type: 'hard' },
  { source: 'checkout-api', target: 'inventory-db', type: 'hard' },
  { source: 'checkout-api', target: 'payment-gw', type: 'hard' },
];

const FAQS = [
  {
    q: 'Do I need to run a local Python backend to try it?',
    a: 'No. ImpactEngine runs a full deterministic cascade engine directly in your browser, and also connects to the FastAPI + NetworkX API on /api when deployed or running locally.',
  },
  {
    q: 'How does GitHub repository ingestion work?',
    a: 'Paste any public GitHub repository URL. ImpactEngine inspects the repository tree and extracts services, databases, queues, and hard/soft dependencies into an interactive topology.',
  },
  {
    q: 'What is the difference between Hard and Soft dependencies?',
    a: 'A hard dependency is synchronous and blocking: if the downstream target crashes, the caller breaks immediately. A soft dependency degrades gracefully with fallback or async lag instead of taking the caller offline.',
  },
  {
    q: 'What does Circuit Breaker Mitigation do?',
    a: 'Marking a service as mitigated converts its hard edges into soft fallback paths so you can measure—node by node—how many downstream services are saved from a full outage.',
  },
];

export function LandingPage({
  theme,
  themes,
  onSelectTheme,
  onLaunchApp,
}: LandingPageProps) {
  const [scrolled, setScrolled] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const [heroFaultNode, setHeroFaultNode] = useState<string>('inventory-db');
  const [heroMode, setHeroMode] = useState<FailureType>('down');
  const [heroMitigated, setHeroMitigated] = useState<boolean>(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      setShowBackTop(window.scrollY > 220);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const heroSim = useMemo(() => {
    const mitigated = heroMitigated ? ['checkout-api'] : [];
    return simulateGraphCascade(ECOMMERCE_PRESET, heroFaultNode, heroMode, mitigated);
  }, [heroFaultNode, heroMode, heroMitigated]);

  const nodeStateLookup = useMemo(() => {
    const map = new Map<string, 'root' | 'broken' | 'warning' | 'healthy'>();
    for (const n of HERO_STAGE_NODES) {
      map.set(n.id, 'healthy');
    }
    map.set(heroSim.root_cause, 'root');
    for (const item of heroSim.cascade) {
      map.set(item.id, item.state === 'broken' ? 'broken' : 'warning');
    }
    return map;
  }, [heroSim]);

  return (
    <div
      className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] selection:bg-orange-400/25"
      style={{ backgroundImage: 'var(--bg-atmosphere)' }}
    >
      {/* Floating Sticky Navbar */}
      <div className="sticky top-0 z-40 px-4 pt-3 sm:px-6 lg:px-10">
        <header
          className={`mx-auto grid h-[60px] max-w-[1440px] grid-cols-2 items-center rounded-xl px-4 transition-all duration-300 md:grid-cols-[1fr_auto_1fr] ${
            scrolled
              ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 shadow-lg backdrop-blur-xl'
              : 'border border-transparent bg-transparent'
          }`}
        >
          <button
            type="button"
            onClick={handleBackToTop}
            className="flex items-center gap-2.5 justify-self-start rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${theme.accentBorder} ${theme.accentSoft} ${theme.accentInk}`}
            >
              <Layers className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              ImpactEngine
            </span>
          </button>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[var(--text-secondary)] md:flex"
          >
            <a href="#propagation" className="transition-colors hover:text-[var(--text-primary)]">
              Propagation
            </a>
            <a href="#workflow" className="transition-colors hover:text-[var(--text-primary)]">
              Workflow
            </a>
            <a href="#faq" className="transition-colors hover:text-[var(--text-primary)]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5 justify-self-end">
            <div
              className="hidden items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 sm:flex"
              role="group"
              aria-label="Theme switcher"
            >
              {themes.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    title={`${t.label} theme`}
                    className={`flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span className="hidden lg:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onLaunchApp('demo')}
              className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all active:translate-y-[1px] active:scale-[0.99] ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
            >
              <span>Launch Simulator</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Hero: Asymmetric Product-Forward Stage */}
      <section
        id="top"
        className="mx-auto max-w-[1440px] px-4 pt-10 pb-20 sm:px-6 md:pt-14 md:pb-28 lg:px-10"
      >
        <div className="grid items-center gap-10 lg:grid-cols-[44%_minmax(0,1fr)] lg:gap-14">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <span className={`h-2 w-2 rounded-full ${theme.accentBg}`} />
              <span>Real-time failure propagation engine</span>
            </div>

            <h1
              className="mt-5 font-display font-bold tracking-[-0.028em] text-[var(--text-primary)]"
              style={{
                fontSize: 'clamp(40px, 4.8vw, 68px)',
                lineHeight: 0.98,
                maxWidth: '13ch',
                textWrap: 'balance',
              }}
            >
              Trace the blast radius before production does.
            </h1>

            <p
              className="mt-5 text-[var(--text-secondary)]"
              style={{
                fontSize: 'clamp(16px, 1.3vw, 19px)',
                lineHeight: 1.55,
                maxWidth: '40ch',
              }}
            >
              Inject a crash or 10x latency spike into any node in your dependency graph. See
              what breaks, what degrades, and which circuit breakers save the stack.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchApp('demo')}
                className={`inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition-all active:translate-y-[1px] active:scale-[0.99] ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
              >
                <Zap className="h-4 w-4" />
                <span>Try Live E-Commerce Demo</span>
              </button>

              <button
                type="button"
                onClick={() => onLaunchApp('source')}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] active:translate-y-[1px]"
              >
                <FolderGit2 className="h-4 w-4" />
                <span>Ingest GitHub Repo</span>
              </button>
            </div>

            <p className="mt-4 font-mono text-xs text-[var(--text-muted)]">
              Runs in browser or FastAPI + NetworkX. No sign-up required.
            </p>
          </motion.div>

          {/* Right Stage: Interactive Mini Blast-Radius Preview */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
              {/* Stage Header Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-alt)] px-4 py-3">
                <div className="flex items-center gap-2">
                  <Network className={`h-4 w-4 ${theme.accentInk}`} />
                  <span className="font-mono text-xs font-medium text-[var(--text-primary)]">
                    interactive-preview.graph
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHeroMode(heroMode === 'down' ? 'degraded' : 'down')}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      heroMode === 'down'
                        ? 'border-red-500/40 bg-red-500/12 text-red-400'
                        : 'border-amber-500/40 bg-amber-500/12 text-amber-400'
                    }`}
                  >
                    {heroMode === 'down' ? 'MODE: DOWN' : 'MODE: 10x LATENCY'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setHeroMitigated((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      heroMitigated
                        ? `${theme.accentBorder} ${theme.accentSoft} ${theme.accentInk}`
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Shield className="h-3 w-3" />
                    <span>{heroMitigated ? 'Breaker: ON' : 'Breaker: OFF'}</span>
                  </button>
                </div>
              </div>

              {/* Graph Canvas */}
              <div className="relative h-[340px] w-full bg-[var(--bg-canvas)] sm:h-[370px]">
                {/* Subtle architectural dot pattern */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'radial-gradient(var(--border-hairline) 1.25px, transparent 1.25px)',
                    backgroundSize: '22px 22px',
                  }}
                />

                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {HERO_STAGE_EDGES.map((edge) => {
                    const src = HERO_STAGE_NODES.find((n) => n.id === edge.source);
                    const tgt = HERO_STAGE_NODES.find((n) => n.id === edge.target);
                    if (!src || !tgt) return null;

                    const srcState = nodeStateLookup.get(edge.source) ?? 'healthy';
                    const tgtState = nodeStateLookup.get(edge.target) ?? 'healthy';
                    const isAffected =
                      (srcState === 'broken' || srcState === 'warning') &&
                      tgtState !== 'healthy';
                    const brokenEdge = isAffected && srcState === 'broken';

                    const stroke = brokenEdge
                      ? '#EF4444'
                      : isAffected
                        ? '#F59E0B'
                        : 'var(--border-hairline)';

                    return (
                      <line
                        key={`${edge.source}-${edge.target}`}
                        x1={src.x}
                        y1={src.y}
                        x2={tgt.x}
                        y2={tgt.y}
                        stroke={stroke}
                        strokeWidth={isAffected ? 0.65 : 0.35}
                        strokeDasharray={edge.type === 'soft' ? '1.6 1.2' : undefined}
                        opacity={isAffected ? 0.95 : 0.6}
                      />
                    );
                  })}
                </svg>

                {HERO_STAGE_NODES.map((node) => {
                  const state = nodeStateLookup.get(node.id) ?? 'healthy';
                  const isFaultTarget = node.id === heroFaultNode;
                  const stateClasses =
                    state === 'root'
                      ? 'border-red-500 bg-red-500/15 text-red-300 ring-2 ring-red-500/35'
                      : state === 'broken'
                        ? 'border-red-500/60 bg-red-500/10 text-[var(--text-primary)]'
                        : state === 'warning'
                          ? 'border-amber-500/60 bg-amber-500/10 text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setHeroFaultNode(node.id)}
                      style={{ left: `${node.x}%`, top: `${node.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-2.5 py-1.5 text-left transition-all duration-200 hover:scale-[1.03] ${stateClasses}`}
                    >
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            state === 'root' || state === 'broken'
                              ? 'bg-red-500'
                              : state === 'warning'
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                        />
                        <span className="text-[11px] font-semibold leading-none sm:text-xs">
                          {node.label}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider opacity-70">
                        {isFaultTarget ? 'Fault Injected' : node.tier}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Stage Footer Telemetry Strip */}
              <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] bg-[var(--bg-surface-alt)] sm:grid-cols-4">
                <div className="px-4 py-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Click node to test</div>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {HERO_TARGETS.slice(0, 2).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setHeroFaultNode(t.id)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                          heroFaultNode === t.id
                            ? `${theme.accentSoft} ${theme.accentInk}`
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t.label.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="px-4 py-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Blast radius</div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                    {heroSim.blast_radius_count} services (
                    {Math.round(
                      (heroSim.blast_radius_count /
                        Math.max(ECOMMERCE_PRESET.nodes.length - 1, 1)) *
                        100
                    )}
                    %)
                  </div>
                </div>
                <div className="px-4 py-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Broken / Degraded</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    <span className="text-red-400">{heroSim.broken_count}</span>
                    <span className="text-[var(--text-muted)]"> / </span>
                    <span className="text-amber-400">{heroSim.warning_count}</span>
                  </div>
                </div>
                <div className="px-4 py-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Criticality</div>
                  <div
                    className={`font-mono text-sm font-semibold ${
                      heroSim.criticality === 'CRITICAL' || heroSim.criticality === 'HIGH'
                        ? 'text-red-400'
                        : heroSim.criticality === 'MEDIUM'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {heroSim.criticality}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 2: Propagation Rules (Semantic Contrast) */}
      <section
        id="propagation"
        className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface-alt)] py-20 md:py-28"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className={`font-mono text-xs uppercase tracking-widest ${theme.accentInk}`}>
              Deterministic Rules
            </p>
            <h2
              className="mt-3 font-display font-bold tracking-[-0.025em] text-[var(--text-primary)]"
              style={{ fontSize: 'clamp(30px, 3.6vw, 48px)', lineHeight: 1.05 }}
            >
              Not every outage breaks the same way.
            </h2>
            <p className="mt-4 text-base text-[var(--text-secondary)]">
              ImpactEngine walks your directed graph upstream from callee to caller, applying edge
              semantics and SLA thresholds at every hop.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 font-mono text-xs text-red-400">
                <Flame className="h-3.5 w-3.5" />
                <span>HARD DEPENDENCY</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                Synchronous failures cascade.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                When a blocking dependency crashes—or a 10x latency spike exceeds the caller&apos;s
                SLA budget—the caller flips to <span className="font-mono text-red-400">BROKEN</span>{' '}
                and propagates further upstream.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs text-amber-400">
                <Activity className="h-3.5 w-3.5" />
                <span>SOFT / ASYNC</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                Fallbacks absorb the shock.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Async queues, caches, and optional paths mark callers as{' '}
                <span className="font-mono text-amber-400">DEGRADED</span> instead of crashing,
                attenuating latency spikes hop by hop.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-xs ${theme.accentBorder} ${theme.accentSoft} ${theme.accentInk}`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>CIRCUIT BREAKER</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                Test mitigations before coding.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Toggle circuit-breaker isolation on any service to convert its hard edges to soft
                fallbacks and immediately see the exact number of services saved.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Clean 3-Step Workflow */}
      <section id="workflow" className="py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className={`font-mono text-xs uppercase tracking-widest ${theme.accentInk}`}>
                Three-Step Loop
              </p>
              <h2
                className="mt-3 font-display font-bold tracking-[-0.025em] text-[var(--text-primary)]"
                style={{ fontSize: 'clamp(30px, 3.6vw, 48px)', lineHeight: 1.05 }}
              >
                From repository to blast report in seconds.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onLaunchApp('explore')}
              className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span>Open Full Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Load a topology',
                body: 'Start with the 12-node E-Commerce stack, inspect any public GitHub repository, or paste a custom JSON service manifest.',
                icon: GitBranch,
              },
              {
                step: '02',
                title: 'Inject a failure',
                body: 'Pick any node and trigger either a hard crash (DOWN) or a 10x latency spike. Add circuit-breaker mitigations to compare.',
                icon: Zap,
              },
              {
                step: '03',
                title: 'Replay & export',
                body: 'Step through the cascade hop by hop, inspect single-point-of-failure rankings, and export the impact dossier as JSON.',
                icon: Network,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                      STEP {item.step}
                    </span>
                    <Icon className={`h-4 w-4 ${theme.accentInk}`} />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Architectural Grid FAQ */}
      <section
        id="faq"
        className="border-t border-[var(--border-hairline)] py-20 md:py-28"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border-hairline) 1px, transparent 1px), linear-gradient(to bottom, var(--border-hairline) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
        }}
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10 shadow-xl">
            <p className={`font-mono text-xs uppercase tracking-widest ${theme.accentInk}`}>
              Questions
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              How it runs.
            </h2>

            <div className="mt-8 divide-y divide-[var(--border-hairline)]">
              {FAQS.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-display text-base font-semibold text-[var(--text-primary)]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Find your single points of failure first.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
              Open the topology explorer, inject a failure, and inspect every downstream hop in real
              time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchApp('demo')}
            className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl px-6 text-sm font-semibold transition-all active:translate-y-[1px] ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
          >
            <span>Launch ImpactEngine</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface-alt)] py-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <Layers className={`h-3.5 w-3.5 ${theme.accentInk}`} />
            <span className="font-medium text-[var(--text-secondary)]">ImpactEngine</span>
            <span>— Failure propagation &amp; blast-radius simulator</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="https://github.com/Utkarshbyte/ImpactEngine"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={() => onLaunchApp('demo')}
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              Simulator
            </button>
          </div>
        </div>
      </footer>
      {/* Floating Back-to-Top / Back Button when scrolled into sections */}
      {showBackTop && (
        <button
          type="button"
          onClick={handleBackToTop}
          aria-label="Back to top"
          className="fixed bottom-5 right-5 z-40 inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 px-3.5 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-md transition-all hover:bg-[var(--bg-subtle)] active:translate-y-[1px]"
        >
          <ArrowUp className={`h-3.5 w-3.5 ${theme.accentInk}`} />
          <span>Back to top</span>
        </button>
      )}
    </div>
  );
}
