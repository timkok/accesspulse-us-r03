import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Filter,
  HelpCircle,
  History,
  Layers,
  Link2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DeltaCategory, FilterState, PharmaEvent, WorkbenchPayload } from './types';
import {
  DEFAULT_FILTERS,
  buildMultiBriefText,
  filterAndSortEvents,
  formatDateWithPrecision,
  getActiveFilterChips,
  getClassificationBadgeClass,
  getDeltaCategoryLabel,
  getDirectProofLink,
  getEvidenceBadgeClass,
  getPolicyStatusBadgeClass,
  inferDeltaCategory,
  qualifiesAsTodayNews,
} from './utils/workbenchLogic';
import { EventDetailView } from './components/EventDetailView';
import { MfpExplorerView } from './components/MfpExplorerView';

type ActiveTab = 'home' | 'explorer' | 'calendar' | 'mfp' | 'runs';
type SnapshotChoice = 'rolling' | 'r02' | 'r01';
type DeltaFilter = 'all' | DeltaCategory;

const SNAPSHOT_URLS: Record<SnapshotChoice, string> = {
  rolling: './data/workbench_db.json',
  r02: './data/snapshots/snapshot_2026-12-01_1130ET.json',
  r01: './data/snapshots/snapshot_2026-12-01_0700ET.json',
};

function getCurrentETDate(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return '2026-12-01';
  }
}

export default function App() {
  const [snapshotChoice, setSnapshotChoice] = useState<SnapshotChoice>('rolling');
  const [data, setData] = useState<WorkbenchPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [deltaTab, setDeltaTab] = useState<DeltaFilter>('all');
  const [highlightedRunId, setHighlightedRunId] = useState<string | null>(null);
  const [savedScrollY, setSavedScrollY] = useState(0);
  const [basketIds, setBasketIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ap_brief_basket');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [basketOpen, setBasketOpen] = useState(false);
  const [basketMode, setBasketMode] = useState<'executive' | 'mba'>('executive');
  const [basketCopied, setBasketCopied] = useState(false);

  const loadSnapshot = async (choice: SnapshotChoice) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(`${SNAPSHOT_URLS[choice]}?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json: WorkbenchPayload = await resp.json();
      setData(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '加载公开数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot(snapshotChoice);
  }, [snapshotChoice]);

  useEffect(() => {
    try {
      localStorage.setItem('ap_brief_basket', JSON.stringify(basketIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [basketIds]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        if (basketOpen) setBasketOpen(false);
        else if (selectedEventId) handleBackToList();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEventId, basketOpen, savedScrollY]);

  const handleOpenEvent = (eventId: string) => {
    setSavedScrollY(window.scrollY);
    setSelectedEventId(eventId);
    window.scrollTo(0, 0);
  };

  const handleBackToList = () => {
    setSelectedEventId(null);
    setTimeout(() => window.scrollTo({ top: savedScrollY }), 0);
  };

  const handleInspectRun = (runId: string) => {
    setSelectedEventId(null);
    setHighlightedRunId(runId);
    setActiveTab('runs');
    setTimeout(() => {
      const el = document.getElementById(`run-${runId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const toggleBasket = (eventId: string) => {
    setBasketIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const targetDateEt = data?.meta.cutoff_et.slice(0, 10) || '2026-12-01';
  const liveEtDate = getCurrentETDate();

  const facets = useMemo(() => {
    if (!data) return { topics: [], companies: [], products: [], payers: [], roles: [] };
    const topics = new Set<string>();
    const companies = new Set<string>();
    const products = new Set<string>();
    const payers = new Set<string>();
    const roles = new Set<string>();
    for (const e of data.events) {
      e.topics.forEach((t) => topics.add(t));
      e.impacted_entities.companies.forEach((c) => companies.add(c));
      e.impacted_entities.products.forEach((p) => products.add(p));
      e.impacted_entities.payers.forEach((p) => payers.add(p));
      e.impacted_entities.roles.forEach((r) => roles.add(r));
    }
    return {
      topics: [...topics].sort(),
      companies: [...companies].sort(),
      products: [...products].sort(),
      payers: [...payers].sort(),
      roles: [...roles].sort(),
    };
  }, [data]);

  const filteredEvents = useMemo(() => {
    if (!data) return [];
    return filterAndSortEvents(data.events, data.claims, filters, targetDateEt);
  }, [data, filters, targetDateEt]);

  const activeChips = useMemo(() => getActiveFilterChips(filters), [filters]);

  if (loading && !data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#475569' }}>
        正在加载 AccessPulse US 美国制药商业情报晨报...
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#be123c' }}>
        加载失败：{errorMsg || '无法读取数据快照'}
      </div>
    );
  }

  const todayNewEvents = data.events
    .filter((e) => qualifiesAsTodayNews(e, targetDateEt))
    .sort((a, b) => (b.commercial_impact_score * 0.55 + b.urgency_score * 0.45) - (a.commercial_impact_score * 0.55 + a.urgency_score * 0.45));
  const effectiveTodayEvents = data.events.filter((e) => e.is_effective_today);
  const past7dEvents = data.events
    .filter((e) => e.is_in_7d_window && e.classification !== 'duplicate_only')
    .sort((a, b) => b.commercial_impact_score - a.commercial_impact_score);
  const upcoming90dFinalized = data.events
    .filter((e) => e.is_in_90d_calendar && !e.is_effective_today && (e.policy_status === 'finalized' || e.policy_status === 'withdrawn'))
    .sort((a, b) => (a.dates.effective_date || '9999-12-31').localeCompare(b.dates.effective_date || '9999-12-31'));
  const upcoming90dTentative = data.events
    .filter((e) => e.is_in_90d_calendar && !e.is_effective_today && e.policy_status !== 'finalized' && e.policy_status !== 'withdrawn')
    .sort((a, b) => (a.dates.effective_date || '9999-12-31').localeCompare(b.dates.effective_date || '9999-12-31'));
  const upcoming90dAll = data.events
    .filter((e) => e.is_in_90d_calendar)
    .sort((a, b) => (a.dates.effective_date || '9999-12-31').localeCompare(b.dates.effective_date || '9999-12-31'));
  const uncertaintyEvents = data.events
    .filter((e) => e.uncertainties.missing_evidence || e.classification === 'needs_verification' || e.time_uncertainty)
    .sort((a, b) => b.urgency_score - a.urgency_score);
  const mergedDupTotal = data.events.reduce((acc, e) => acc + (e.merged_duplicate_count || 0), 0);
  const duplicateReprintClaims = data.claims.filter((c) => c.is_duplicate_reprint);

  // Delta counts for Judgment 2
  const newEventsList = data.events.filter((e) => inferDeltaCategory(e) === 'new_event' && e.is_in_7d_window);
  const substantiveRevList = data.events.filter((e) => inferDeltaCategory(e) === 'substantive_revision');
  const backfillList = data.events.filter((e) => inferDeltaCategory(e) === 'backfill');
  const pendingVerifyList = data.events.filter((e) => inferDeltaCategory(e) === 'pending_verification');
  const dupClusterOwners = data.events.filter((e) => (e.merged_duplicate_count || 0) > 0);

  const deltaDisplayEvents = (() => {
    if (deltaTab === 'new_event') return newEventsList;
    if (deltaTab === 'substantive_revision') return substantiveRevList;
    if (deltaTab === 'backfill') return backfillList;
    if (deltaTab === 'pending_verification') return pendingVerifyList;
    if (deltaTab === 'duplicate_merged') return dupClusterOwners;
    return past7dEvents;
  })();

  // Pick #1 must-read morning event: prefer today's top priority verified change, else effective today, else top 7d
  const heroEvent: PharmaEvent = todayNewEvents[0] || effectiveTodayEvents[0] || past7dEvents[0] || data.events[0];
  const heroProof = getDirectProofLink(heroEvent, data.claims);
  const latestRun = data.pipeline_runs[0];
  const batchDate = (data.meta.published_at_et || data.meta.last_run_et || data.meta.cutoff_et).slice(0, 10);
  const batchDateMismatch = liveEtDate !== batchDate && snapshotChoice === 'rolling';
  const checkedScopeList =
    data.meta.checked_sources_scope ||
    latestRun?.sources_checked?.map((s) => `${s.name} (HTTP ${s.http})`) || [data.meta.coverage_note];

  const selectedEvent: PharmaEvent | undefined = selectedEventId
    ? data.events.find((e) => e.event_id === selectedEventId)
    : undefined;

  const basketEvents = data.events.filter((e) => basketIds.includes(e.event_id));
  const multiBriefText = buildMultiBriefText(basketEvents, data.claims, basketMode, data.meta.cutoff_et);

  const handleCopyMultiBrief = async () => {
    try {
      await navigator.clipboard.writeText(multiBriefText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = multiBriefText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setBasketCopied(true);
    setTimeout(() => setBasketCopied(false), 2000);
  };

  const sortReasonLabel: Record<FilterState['sortBy'], string> = {
    priority: '按综合商业优先级排序（0.55×商业影响 + 0.45×紧迫度）',
    impact: '按商业影响分降序排序（优先高净价/高市场体量事件）',
    urgency: '按紧迫度降序排序（优先当日生效与近期截止）',
    announcement_date: '按事件/实质更新日期降序排序',
    effective_date: '按生效/目标日期升序排序（越近越靠前）',
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <h1 className="brand-title">
              <ShieldCheck size={20} />
              AccessPulse US｜早 7 点药策晨报
            </h1>
            <p className="brand-sub">
              2 分钟看懂今日四问 · 直达原文条款/页码 · Market Access &amp; Rutgers MBA
            </p>
          </div>
          <div className="topbar-actions">
            <select
              aria-label="切换数据版本"
              id="snapshot-selector"
              value={snapshotChoice}
              onChange={(e) => {
                setSelectedEventId(null);
                setSnapshotChoice(e.target.value as SnapshotChoice);
              }}
              style={{
                background: 'rgba(255,255,255,0.14)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: 8,
                padding: '7px 10px',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <option value="rolling" style={{ color: '#0f172a' }}>R03 最新版 (Rolling ET)</option>
              <option value="r02" style={{ color: '#0f172a' }}>R02 快照 (12/1 11:30 ET)</option>
              <option value="r01" style={{ color: '#0f172a' }}>R01 快照 (12/1 07:00 ET)</option>
            </select>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setBasketOpen(true)}
              id="btn-open-basket"
            >
              <BookmarkCheck size={15} /> 简报篮 ({basketEvents.length})
            </button>
            <a className="btn btn-ghost-dark" href="./data/events.csv" download="accesspulse_events.csv">
              <Download size={14} /> CSV
            </a>
          </div>
        </div>
      </header>

      {/* R03 Freshness, Cutoff, Full-Check, Gap & Batch-Date Banner */}
      <div className="freshness-bar">
        <div className="freshness-inner">
          <div className="freshness-metrics">
            <span className="metric-pill">
              <Sparkles size={13} color="#1d4ed8" />
              最近公开发布：<strong id="meta-published-at">{data.meta.published_at_et || data.meta.last_run_et}</strong>
              {latestRun && (
                <button
                  type="button"
                  className="trace-run-btn"
                  id="btn-trace-latest-run"
                  onClick={() => handleInspectRun(latestRun.run_id)}
                >
                  <Link2 size={11} /> 已更新 · {latestRun.run_id}
                </button>
              )}
            </span>
            <span className="metric-pill">
              <CalendarClock size={13} color="#1d4ed8" />
              资料截止：<strong id="meta-cutoff-et">{data.meta.cutoff_et}</strong>
            </span>
            <span className="metric-pill">
              <CheckCircle2 size={13} color="#047857" />
              最近完整核查截止：<strong id="meta-last-full-success">{data.meta.last_full_success_et}</strong>
            </span>
            <span className="metric-pill">
              <Activity size={13} />
              覆盖窗口：{data.meta.seven_day_window_start_et} — {data.meta.seven_day_window_end_et}
            </span>
          </div>

          <div className="batch-date-strip" id="meta-batch-identity">
            <span>
              <strong>当前晨报归属：</strong>{batchDate} 批次（美东 <code>America/New_York</code>）
              {batchDateMismatch && ` ｜ 注意：当前美东日为 ${liveEtDate}，今日尚无更新批次，眼前展示的是 ${batchDate} 已发布晨报`}
              {todayNewEvents.length === 0 && ` ｜ 当日核实新增为 0（见下方本次实际检查范围）`}
            </span>
          </div>

          {data.meta.gap_summary && (
            <div className="gap-strip" id="meta-gap-summary">
              <strong>本轮缺口：</strong>{data.meta.gap_summary}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Navigation Tabs */}
      <nav className="nav-tabs" aria-label="主导航">
        <div className="nav-tabs-inner">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'home' && !selectedEvent ? 'active' : ''}`}
            onClick={() => {
              setSelectedEventId(null);
              setActiveTab('home');
            }}
            id="tab-home"
          >
            <Sparkles size={15} /> 早 7 点晨报（2 分钟四问）
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'explorer' && !selectedEvent ? 'active' : ''}`}
            onClick={() => {
              setSelectedEventId(null);
              setActiveTab('explorer');
            }}
            id="tab-explorer"
          >
            <Filter size={15} /> 组合筛选与全部事件 ({data.events.length})
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'calendar' && !selectedEvent ? 'active' : ''}`}
            onClick={() => {
              setSelectedEventId(null);
              setActiveTab('calendar');
            }}
            id="tab-calendar"
          >
            <CalendarClock size={15} /> 生效与未来 90 天 ({upcoming90dAll.length})
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'mfp' && !selectedEvent ? 'active' : ''}`}
            onClick={() => {
              setSelectedEventId(null);
              setActiveTab('mfp');
            }}
            id="tab-mfp"
          >
            <Database size={15} /> IRA MFP 价格台账 ({data.cms_mfp_summary.length})
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'runs' && !selectedEvent ? 'active' : ''}`}
            onClick={() => {
              setSelectedEventId(null);
              setActiveTab('runs');
            }}
            id="tab-runs"
          >
            <Layers size={15} /> 用量账本与运行记录 ({data.pipeline_runs.length})
          </button>
        </div>
      </nav>

      <main className="main-content">
        {errorMsg && (
          <div className="callout callout-warn" role="alert">
            提示：{errorMsg}
          </div>
        )}

        {selectedEvent ? (
          <EventDetailView
            event={selectedEvent}
            claims={data.claims}
            inBasket={basketIds.includes(selectedEvent.event_id)}
            onToggleBasket={toggleBasket}
            onBack={handleBackToList}
            onInspectRun={handleInspectRun}
          />
        ) : (
          <>
            {/* HOME VIEW */}
            {activeTab === 'home' && (
              <>
                {/* Q1: 2-MINUTE HERO CARD WITH DIRECT PROOF & PRIOR BASELINE LINKS */}
                <section className="hero-card" aria-label="今天先看什么">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div className="hero-eyebrow" style={{ marginBottom: 0 }}>
                      <Sparkles size={14} /> 1. 今天先看什么？（2 分钟首要已核实变化）
                    </div>
                    <div className="badge-row">
                      <span className="badge badge-blue">
                        生效日：{formatDateWithPrecision(heroEvent.dates.effective_date, heroEvent.dates.effective_date_precision)}
                      </span>
                      {(heroEvent.last_updated_run_id || latestRun) && (
                        <button
                          type="button"
                          className="trace-run-btn"
                          onClick={() => handleInspectRun((heroEvent.last_updated_run_id || latestRun?.run_id)!)}
                        >
                          <Link2 size={11} /> 已更新 · {heroEvent.last_updated_run_id || latestRun?.run_id}
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="event-title-btn"
                    style={{ fontSize: '1.14rem', marginBottom: 4 }}
                    onClick={() => handleOpenEvent(heroEvent.event_id)}
                    id="hero-event-btn"
                  >
                    {heroEvent.title_zh}
                  </button>
                  <div style={{ fontSize: '0.82rem', color: 'var(--navy)', marginBottom: 8 }}>
                    <strong>点名机构/计划与产品：</strong>
                    {heroEvent.impacted_entities.payers.join(' / ')} ｜ 产品：{heroEvent.impacted_entities.products.join(', ')} ｜ 渠道：{heroEvent.channels.join(' / ')}
                  </div>

                  <div className="hero-grid">
                    <div className="hero-cell">
                      <div className="hero-cell-title">旧条件（此前基线）</div>
                      <div>{heroEvent.old_state || heroEvent.analysis_chain.prior_state}</div>
                    </div>
                    <div className="hero-cell" style={{ background: '#eff6ff', borderColor: '#93c5fd' }}>
                      <div className="hero-cell-title" style={{ color: '#1d4ed8' }}>新条件与生效时间</div>
                      <div>{heroEvent.new_state || heroEvent.delta_from_prior_state}</div>
                    </div>
                    <div className="hero-cell">
                      <div className="hero-cell-title">为什么今天值得看？</div>
                      <div>{heroEvent.why_now || heroEvent.ranking_rationale}</div>
                    </div>
                  </div>

                  {/* Direct First-Screen Proof & Old Version Links (Required by R03) */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    {heroProof.url && (
                      <a
                        href={heroProof.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                        id="hero-direct-proof-link"
                      >
                        核对原文（{heroProof.locator.slice(0, 30)}） <ExternalLink size={13} />
                      </a>
                    )}
                    {heroEvent.prior_baseline_url && (
                      <a
                        href={heroEvent.prior_baseline_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                        id="hero-prior-baseline-link"
                      >
                        <History size={13} /> 旧版对照 <ExternalLink size={12} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleOpenEvent(heroEvent.event_id)}
                      id="hero-detail-btn"
                    >
                      打开 6 步分析与简报 →
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${basketIds.includes(heroEvent.event_id) ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => toggleBasket(heroEvent.event_id)}
                      id="hero-basket-btn"
                    >
                      {basketIds.includes(heroEvent.event_id) ? <><BookmarkCheck size={14} /> 已在简报篮</> : <><BookmarkPlus size={14} /> 加入简报</>}
                    </button>
                  </div>
                </section>

                {/* KPI Overview Row */}
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">当日新核实 / 实质变化</div>
                    <div className="kpi-val" id="kpi-today-new">{todayNewEvents.length}</div>
                    <div className="kpi-sub">批次日 {batchDate}（截止 {data.meta.cutoff_et.slice(11, 16)} ET）</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">今日生效（{targetDateEt}）</div>
                    <div className="kpi-val" id="kpi-effective-today">{effectiveTodayEvents.length}</div>
                    <div className="kpi-sub">已生效须立即执行</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">近 7 天去重后主事件</div>
                    <div className="kpi-val" id="kpi-past-7d">{past7dEvents.length}</div>
                    <div className="kpi-sub">已归并 {mergedDupTotal} 篇重复报道</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">未来 90 天待准备</div>
                    <div className="kpi-val" id="kpi-upcoming-90d">{upcoming90dAll.length}</div>
                    <div className="kpi-sub">已定案 {upcoming90dFinalized.length} · 待核/提案 {upcoming90dTentative.length}</div>
                  </div>
                </div>

                {/* Four Core Morning Judgments */}
                <div className="judgment-grid">
                  {/* JUDGMENT 1 REMAINING ITEMS / ZERO SCOPE */}
                  <section className="panel" aria-label="判断一：今天先看什么">
                    <div className="panel-header">
                      <div>
                        <h2 className="panel-title">1. 今日全部已核实动态</h2>
                        <p className="panel-sub">含今天新发生与已有事件实质更新；历史补录与转载不入此列。</p>
                      </div>
                      <span className="badge badge-blue">截止 {data.meta.cutoff_et.slice(0, 16)} ET</span>
                    </div>

                    {todayNewEvents.length === 0 ? (
                      <div className="callout callout-info" id="today-zero-coverage-box">
                        <strong>截至 {data.meta.cutoff_et} 当日核实新增为 0。</strong>
                        <div style={{ marginTop: 6, fontSize: '0.82rem' }}>
                          <strong>本次实际检查范围（{checkedScopeList.length} 项公开源）：</strong>
                          <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                            {checkedScopeList.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      todayNewEvents.map((e) => (
                        <EventCardCompact
                          key={e.event_id}
                          event={e}
                          claims={data.claims}
                          inBasket={basketIds.includes(e.event_id)}
                          onToggleBasket={toggleBasket}
                          onOpen={handleOpenEvent}
                          onInspectRun={handleInspectRun}
                        />
                      ))
                    )}

                    <div className="callout callout-info" style={{ marginTop: 8, marginBottom: 0, fontSize: '0.79rem' }}>
                      <strong>本次实际核查范围（{checkedScopeList.length} 源）：</strong>
                      {checkedScopeList.slice(0, 5).join(' · ')}
                      {checkedScopeList.length > 5 ? ` 等 ${checkedScopeList.length} 个官方来源` : ''}
                    </div>
                  </section>

                  {/* JUDGMENT 2: WHAT DID WE LEARN SINCE LAST BRIEF */}
                  <section className="panel" aria-label="判断二：自上次晨报后，究竟多知道了什么">
                    <div className="panel-header">
                      <div>
                        <h2 className="panel-title">2. 自上次晨报后，究竟多知道了什么？</h2>
                        <p className="panel-sub">严格区分新事件、实质修订、旧事补录、重复报道与待核实线索；周末发生保留真实发生日。</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setFilters({ ...DEFAULT_FILTERS, windowScope: 'past_7d' });
                          setActiveTab('explorer');
                        }}
                      >
                        筛选全部 7 天
                      </button>
                    </div>

                    {/* 5-Category Interactive Switcher */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'all' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('all')}
                      >
                        近7天汇总 ({past7dEvents.length})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'new_event' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('new_event')}
                        id="delta-pill-new"
                      >
                        新事件 ({newEventsList.length})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'substantive_revision' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('substantive_revision')}
                        id="delta-pill-rev"
                      >
                        实质修订 ({substantiveRevList.length})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'backfill' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('backfill')}
                        id="delta-pill-backfill"
                      >
                        旧事补录 ({backfillList.length})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'duplicate_merged' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('duplicate_merged')}
                        id="delta-pill-dup"
                      >
                        重复报道 ({mergedDupTotal})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${deltaTab === 'pending_verification' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setDeltaTab('pending_verification')}
                        id="delta-pill-pending"
                      >
                        待核实线索 ({pendingVerifyList.length})
                      </button>
                    </div>

                    {deltaTab === 'duplicate_merged' && (
                      <div className="callout callout-info" style={{ fontSize: '0.8rem' }}>
                        <strong>已归并 {mergedDupTotal} 篇重复/关联报道（仅计入下方主事件，不虚增新闻条数）：</strong>
                        {duplicateReprintClaims.slice(0, 4).map((cl) => (
                          <div key={cl.claim_id} style={{ marginTop: 4 }}>
                            • <code>{cl.event_id}</code> ← {cl.institution}：{cl.document_title}（{cl.published_date}）
                          </div>
                        ))}
                      </div>
                    )}

                    {deltaTab === 'backfill' && (
                      <div className="callout callout-warn" style={{ fontSize: '0.8rem' }}>
                        旧事补录与 7 天前基线保留各自真实发生日，不进入今日新增；仅有当日新修订者才计入实质更新。
                      </div>
                    )}

                    {deltaDisplayEvents.slice(0, 5).map((e) => {
                      const proof = getDirectProofLink(e, data.claims);
                      return (
                        <div key={e.event_id} className="event-card">
                          <div className="event-card-top">
                            <div className="badge-row">
                              <span className="badge badge-blue">{getDeltaCategoryLabel(inferDeltaCategory(e))}</span>
                              <span className={`badge ${getEvidenceBadgeClass(e.evidence_strength)}`}>{e.evidence_strength_label}</span>
                              {e.merged_duplicate_count > 0 && (
                                <span className="badge badge-slate">归并 {e.merged_duplicate_count} 篇重复</span>
                              )}
                              {e.is_weekend_event && <span className="badge badge-violet">周末发生 · 保留原日</span>}
                            </div>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                              发生日 {e.dates.announcement_date} · 实质变化 {e.dates.substantive_change_date}
                            </span>
                          </div>
                          <button type="button" className="event-title-btn" onClick={() => handleOpenEvent(e.event_id)}>
                            {e.title_zh}
                          </button>
                          <p className="event-summary" style={{ marginBottom: 6 }}>
                            <strong>改了什么：</strong>{e.delta_from_prior_state}
                          </p>
                          <div className="event-meta-row">
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {proof.url && (
                                <a href={proof.url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                                  核对原文 <ExternalLink size={12} />
                                </a>
                              )}
                              {e.prior_baseline_url && (
                                <a href={e.prior_baseline_url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                                  旧版对照 <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => toggleBasket(e.event_id)}
                            >
                              {basketIds.includes(e.event_id) ? '✓ 已在简报篮' : '+ 加入简报'}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {data.meta.r02_to_r03_corrections && data.meta.r02_to_r03_corrections.length > 0 && (
                      <div className="callout callout-today" style={{ marginTop: 8, marginBottom: 0, fontSize: '0.79rem' }}>
                        <strong>R02 → R03 原文复核实质修订（{data.meta.r02_to_r03_corrections.length} 项）：</strong>
                        {data.meta.r02_to_r03_corrections.map((c) => (
                          <div key={c.event_id} style={{ marginTop: 3 }}>
                            • <code>{c.event_id}</code>：{c.change_reason}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* JUDGMENT 3: WHAT TO PREPARE NEXT (SPLIT TODAY VS FINALIZED 90D VS PROPOSED/MONTH) */}
                  <section className="panel" aria-label="判断三：接下来要准备什么">
                    <div className="panel-header">
                      <div>
                        <h2 className="panel-title">3. 接下来要准备什么？</h2>
                        <p className="panel-sub">严格分开「今天生效」与「未来 90 天已定案」，提案与仅月精度原样标注；写清谁在何时准备什么。</p>
                      </div>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('calendar')}>
                        完整时间轴
                      </button>
                    </div>

                    {/* 3A: Effective Today */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#065f46', marginBottom: 6 }}>
                        A) 今天生效（{targetDateEt} 当日生效 · {effectiveTodayEvents.length} 项）
                      </div>
                      {effectiveTodayEvents.map((e) => (
                        <div key={e.event_id} className="event-card" style={{ borderColor: '#a7f3d0', background: '#f0fdf4' }}>
                          <div className="event-card-top">
                            <div className="badge-row">
                              <span className="badge badge-emerald">今日生效 {targetDateEt}</span>
                              <span className="badge badge-slate">{e.dates.contract_year}</span>
                            </div>
                          </div>
                          <button type="button" className="event-title-btn" onClick={() => handleOpenEvent(e.event_id)}>
                            {e.title_zh}
                          </button>
                          <div style={{ fontSize: '0.79rem', color: '#065f46', marginTop: 5 }}>
                            <strong>谁准备：</strong>{e.prep_owner || e.impacted_entities.roles.join(' / ')} ｜ <strong>准备什么：</strong>{e.prep_action || e.analysis_chain.next_verification_steps}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 3B: Finalized Next 90 Days */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e40af', marginBottom: 6 }}>
                        B) 未来 90 天已定案事项（按生效日排序 · 展示前 4 项）
                      </div>
                      {upcoming90dFinalized.slice(0, 4).map((e) => (
                        <div key={e.event_id} className="event-card">
                          <div className="event-card-top">
                            <div className="badge-row">
                              <span className="badge badge-blue">{e.policy_status_label}</span>
                              <span className="badge badge-slate">
                                生效日：{formatDateWithPrecision(e.dates.effective_date, e.dates.effective_date_precision)}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{e.dates.contract_year}</span>
                          </div>
                          <button type="button" className="event-title-btn" onClick={() => handleOpenEvent(e.event_id)}>
                            {e.title_zh}
                          </button>
                          <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', marginTop: 5 }}>
                            <strong>谁何时准备什么：</strong>{e.prep_owner || e.impacted_entities.roles[0]} 须于{' '}
                            {formatDateWithPrecision(e.dates.effective_date, e.dates.effective_date_precision)} 前完成：
                            {e.prep_action || e.analysis_chain.next_verification_steps}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 3C: Proposed / Pending / Month Precision */}
                    {upcoming90dTentative.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400e', marginBottom: 6 }}>
                          C) 提案 / 待核实预计节点（不与已定案混排）
                        </div>
                        {upcoming90dTentative.slice(0, 3).map((e) => (
                          <div key={e.event_id} className="event-card" style={{ borderColor: '#fde68a', background: '#fffbeb' }}>
                            <div className="event-card-top">
                              <div className="badge-row">
                                <span className="badge badge-amber">{e.policy_status_label}</span>
                                <span className="badge badge-slate">
                                  预计/截止：{formatDateWithPrecision(e.dates.effective_date, e.dates.effective_date_precision)}
                                </span>
                              </div>
                            </div>
                            <button type="button" className="event-title-btn" onClick={() => handleOpenEvent(e.event_id)}>
                              {e.title_zh}
                            </button>
                            <div style={{ fontSize: '0.78rem', color: '#92400e', marginTop: 4 }}>
                              <strong>准备动作：</strong>{e.prep_owner || e.impacted_entities.roles[0]} — {e.prep_action || e.analysis_chain.next_verification_steps}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* JUDGMENT 4: WHAT CANNOT BE CONCLUDED YET */}
                  <section className="panel" aria-label="判断四：哪件事还不能下结论">
                    <div className="panel-header">
                      <div>
                        <h2 className="panel-title">4. 哪件事还不能下结论？</h2>
                        <p className="panel-sub">逐条写清具体缺哪份证据、影响哪项商业判断、以及下一步去哪查。</p>
                      </div>
                      <span className="badge badge-amber">共 {uncertaintyEvents.length} 项</span>
                    </div>

                    {uncertaintyEvents.slice(0, 5).map((e) => (
                      <div key={e.event_id} className="event-card">
                        <div className="event-card-top">
                          <div className="badge-row">
                            <span className="badge badge-amber"><HelpCircle size={12} /> 不能直接下结论</span>
                            {e.time_uncertainty && <span className="badge badge-rose">时间待核</span>}
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>紧迫 {e.urgency_score}/100</span>
                        </div>
                        <button type="button" className="event-title-btn" onClick={() => handleOpenEvent(e.event_id)}>
                          {e.title_zh}
                        </button>
                        <div style={{ fontSize: '0.81rem', color: 'var(--text-muted)', marginTop: 6, display: 'grid', gap: 3 }}>
                          <div><strong>• 缺哪份证据：</strong>{e.uncertainties.missing_evidence}</div>
                          <div><strong>• 影响哪项商业判断：</strong>{e.uncertainties.affected_decisions}</div>
                          <div><strong>• 下一步该查哪里：</strong>{e.uncertainties.next_institution_and_doc}</div>
                        </div>
                      </div>
                    ))}
                  </section>
                </div>
              </>
            )}

            {/* EXPLORER VIEW */}
            {activeTab === 'explorer' && (
              <>
                <section className="filter-panel" aria-label="多维组合筛选栏">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <strong style={{ color: 'var(--navy)' }}>组合筛选器（搜索/筛选消耗 0 模型 Token）</strong>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      id="btn-clear-filters"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                    >
                      <X size={14} /> 清除全部筛选
                    </button>
                  </div>

                  <div className="filter-grid">
                    <div className="field">
                      <label htmlFor="flt-q">关键词</label>
                      <input
                        id="flt-q"
                        type="text"
                        placeholder="搜索药名、机构、规则号、关键词..."
                        value={filters.q}
                        onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="flt-window">时间窗口</label>
                      <select
                        id="flt-window"
                        value={filters.windowScope}
                        onChange={(e) => setFilters({ ...filters, windowScope: e.target.value as FilterState['windowScope'] })}
                      >
                        <option value="all">全部窗口</option>
                        <option value="today_new">今日新动态 ({targetDateEt})</option>
                        <option value="past_7d">近 7 天 (11/25–12/1)</option>
                        <option value="effective_today">当日生效 (2026-12-01)</option>
                        <option value="upcoming_90d">未来 90 天待准备</option>
                        <option value="pre_window">7 天前历史基线</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-cls">进展分类</label>
                      <select
                        id="flt-cls"
                        value={filters.classification}
                        onChange={(e) => setFilters({ ...filters, classification: e.target.value })}
                      >
                        <option value="all">全部分类</option>
                        <option value="new_development">新进展</option>
                        <option value="substantive_update">实质更新</option>
                        <option value="needs_verification">待核实</option>
                        <option value="baseline_policy">基线 / 未来90天</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-topic">主题</label>
                      <select
                        id="flt-topic"
                        value={filters.topic}
                        onChange={(e) => setFilters({ ...filters, topic: e.target.value })}
                      >
                        <option value="all">全部主题</option>
                        {facets.topics.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-status">政策状态</label>
                      <select
                        id="flt-status"
                        value={filters.policyStatus}
                        onChange={(e) => setFilters({ ...filters, policyStatus: e.target.value })}
                      >
                        <option value="all">全部状态</option>
                        <option value="effective_today">当日生效</option>
                        <option value="finalized">已定案 / 已批准</option>
                        <option value="proposed">拟议 / 草案</option>
                        <option value="pending_verification">待核实 / 预期</option>
                        <option value="withdrawn">已撤销</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-ev">证据强度</label>
                      <select
                        id="flt-ev"
                        value={filters.evidenceStrength}
                        onChange={(e) => setFilters({ ...filters, evidenceStrength: e.target.value })}
                      >
                        <option value="all">全部强度</option>
                        <option value="strong_primary">强·官方原文核验</option>
                        <option value="moderate_corroborated">中·多方印证/官方缺口</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-company">公司</label>
                      <select
                        id="flt-company"
                        value={filters.company}
                        onChange={(e) => setFilters({ ...filters, company: e.target.value })}
                      >
                        <option value="all">全部公司</option>
                        {facets.companies.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-product">产品</label>
                      <select
                        id="flt-product"
                        value={filters.product}
                        onChange={(e) => setFilters({ ...filters, product: e.target.value })}
                      >
                        <option value="all">全部产品</option>
                        {facets.products.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-payer">Payer / 机构</label>
                      <select
                        id="flt-payer"
                        value={filters.payer}
                        onChange={(e) => setFilters({ ...filters, payer: e.target.value })}
                      >
                        <option value="all">全部 Payer</option>
                        {facets.payers.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-role">影响角色</label>
                      <select
                        id="flt-role"
                        value={filters.role}
                        onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                      >
                        <option value="all">全部角色</option>
                        {facets.roles.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="flt-date">日期筛选（YYYY-MM 或 YYYY-MM-DD）</label>
                      <input
                        id="flt-date"
                        type="text"
                        placeholder="例：2026-12-01 或 2027-01"
                        value={filters.dateFilter}
                        onChange={(e) => setFilters({ ...filters, dateFilter: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="flt-sort">排序方式</label>
                      <select
                        id="flt-sort"
                        value={filters.sortBy}
                        onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as FilterState['sortBy'] })}
                      >
                        <option value="priority">综合商业优先级</option>
                        <option value="impact">商业影响分</option>
                        <option value="urgency">紧迫度</option>
                        <option value="announcement_date">最新事件/更新日</option>
                        <option value="effective_date">最近生效日</option>
                      </select>
                    </div>
                  </div>

                  <div className="filter-status-bar">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <strong id="matched-count">匹配结果：{filteredEvents.length} / {data.events.length} 条主事件</strong>
                      {activeChips.map((chip) => (
                        <button
                          key={chip.key}
                          type="button"
                          className="badge badge-blue"
                          style={{ border: 'none', cursor: 'pointer' }}
                          onClick={() => setFilters({ ...filters, [chip.key]: DEFAULT_FILTERS[chip.key] })}
                        >
                          {chip.label} <X size={11} />
                        </button>
                      ))}
                    </div>
                    <span style={{ color: 'var(--text-soft)', fontSize: '0.79rem' }}>
                      排序理由：{sortReasonLabel[filters.sortBy]}
                    </span>
                  </div>
                </section>

                {filteredEvents.length === 0 ? (
                  <div className="panel" id="zero-results-box" style={{ textAlign: 'center', padding: 32 }}>
                    <AlertCircle size={28} color="#1d4ed8" />
                    <h3 style={{ margin: '8px 0 6px' }}>当前筛选条件下无匹配事件（0 条）</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: 680, margin: '0 auto 14px' }}>
                      实际研究覆盖范围：{data.meta.coverage_note}
                    </p>
                    <button type="button" className="btn btn-primary" onClick={() => setFilters(DEFAULT_FILTERS)}>
                      一键清除筛选查看全部 {data.events.length} 条
                    </button>
                  </div>
                ) : (
                  filteredEvents.map((e) => (
                    <EventCardFull
                      key={e.event_id}
                      event={e}
                      claims={data.claims}
                      inBasket={basketIds.includes(e.event_id)}
                      onToggleBasket={toggleBasket}
                      onOpen={handleOpenEvent}
                      onInspectRun={handleInspectRun}
                    />
                  ))
                )}
              </>
            )}

            {/* CALENDAR VIEW */}
            {activeTab === 'calendar' && (
              <section className="panel" aria-label="生效与未来90天政策时间轴">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">当日生效与未来 90 天政策日历（2026-12-01 → 2027-03-01）</h2>
                    <p className="panel-sub">严格分开「今天生效」「未来 90 天已定案」与「提案/预计/仅月精度」，写清谁在何时准备什么。</p>
                  </div>
                  <span className="badge badge-emerald">当日生效 {effectiveTodayEvents.length} · 已定案 {upcoming90dFinalized.length} · 提案/预计 {upcoming90dTentative.length}</span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>生效 / 目标日（含精度）</th>
                        <th>分组与政策状态</th>
                        <th>政策名称与渠道</th>
                        <th>公告日(精度)</th>
                        <th>适用期 &amp; 合同年度</th>
                        <th>谁何时准备什么</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcoming90dAll.map((e) => (
                        <tr key={e.event_id} style={e.is_effective_today ? { background: '#f0fdf4' } : undefined}>
                          <td>
                            <strong>{formatDateWithPrecision(e.dates.effective_date, e.dates.effective_date_precision)}</strong>
                            {e.is_effective_today && <div><span className="badge badge-emerald">今日生效</span></div>}
                            {e.dates.comment_deadline && (
                              <div style={{ fontSize: '0.75rem', color: '#b45309' }}>意见截止 {e.dates.comment_deadline}</div>
                            )}
                          </td>
                          <td>
                            <span className={`badge ${getPolicyStatusBadgeClass(e.policy_status)}`}>{e.policy_status_label}</span>
                          </td>
                          <td>
                            <button type="button" className="event-title-btn" style={{ fontSize: '0.88rem' }} onClick={() => handleOpenEvent(e.event_id)}>
                              {e.title_zh}
                            </button>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)', marginTop: 3 }}>{e.channels.join(' · ')}</div>
                          </td>
                          <td>{formatDateWithPrecision(e.dates.announcement_date, e.dates.announcement_date_precision)}</td>
                          <td>
                            <div>{e.dates.price_applicability_period}</div>
                            <span className="badge badge-slate">{e.dates.contract_year}</span>
                          </td>
                          <td style={{ fontSize: '0.8rem' }}>
                            <div><strong>谁：</strong>{e.prep_owner || e.impacted_entities.roles.join(', ')}</div>
                            <div style={{ color: 'var(--text-muted)', marginTop: 3 }}>{e.prep_action || e.analysis_chain.next_verification_steps}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* MFP EXPLORER VIEW */}
            {activeTab === 'mfp' && <MfpExplorerView records={data.cms_mfp_summary} />}

            {/* RUNS & R03 USAGE LEDGER VIEW */}
            {activeTab === 'runs' && (
              <section className="panel" aria-label="本次运行用量表、未变文件跳过演示与运行历史">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">模型资源用量表、未变跳过验证与运行日志</h2>
                    <p className="panel-sub">
                      明确区分「建设阶段」「这一次更新（脚本额外 API 层 vs Agent 核验层）」与「访客操作」；平台未披露指标标为「未提供」。
                    </p>
                  </div>
                </div>

                {/* 1. R03 Three-Stage Usage Table */}
                {data.meta.usage_ledger_rows && data.meta.usage_ledger_rows.length > 0 && (
                  <div style={{ marginBottom: 18 }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', color: 'var(--navy)' }}>
                      一、本次运行模型与 Token 用量表（R03 三阶段分账）
                    </h3>
                    <div className="table-wrap">
                      <table id="usage-ledger-table">
                        <thead>
                          <tr>
                            <th>阶段 / 层级</th>
                            <th>实际模型</th>
                            <th>推理强度</th>
                            <th>调用次数</th>
                            <th>输入 Token</th>
                            <th>输出 Token</th>
                            <th>统计范围与说明</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.meta.usage_ledger_rows.map((row, idx) => (
                            <tr key={idx}>
                              <td>
                                <strong>{row.stage}</strong>
                                {row.layer && <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>{row.layer}</div>}
                              </td>
                              <td><code>{row.model}</code></td>
                              <td>{row.reasoning_effort}</td>
                              <td><strong>{row.calls}</strong></td>
                              <td>{row.input_tokens}</td>
                              <td>{row.output_tokens}</td>
                              <td style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>{row.statistical_scope}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 2. Real Unchanged File Skip Demo */}
                {data.meta.unchanged_skip_demo && (
                  <div className="callout callout-today" id="unchanged-skip-demo-box" style={{ marginBottom: 18 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>
                      二、真实未变文件跳过演示（日常更新省 Token 机制实证）
                    </div>
                    <div style={{ fontSize: '0.82rem' }}>
                      <div><strong>检查来源：</strong>{data.meta.unchanged_skip_demo.source_name}（HTTP {data.meta.unchanged_skip_demo.http_status} · 核对时间 {data.meta.unchanged_skip_demo.checked_at_et}）</div>
                      <div><strong>真实 URL：</strong><a href={data.meta.unchanged_skip_demo.url} target="_blank" rel="noreferrer">{data.meta.unchanged_skip_demo.url} ↗</a></div>
                      <div><strong>实测 SHA-256 摘要：</strong><code>{data.meta.unchanged_skip_demo.sha256}</code></div>
                      <div><strong>跳过的步骤：</strong>{data.meta.unchanged_skip_demo.skipped_steps.join(' · ')}</div>
                      <div><strong>判定依据：</strong>{data.meta.unchanged_skip_demo.reason}</div>
                    </div>
                  </div>
                )}

                {/* 3. R02 -> R03 Verification Corrections Table */}
                {data.meta.r02_to_r03_corrections && data.meta.r02_to_r03_corrections.length > 0 && (
                  <div style={{ marginBottom: 18 }}>
                    <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', color: 'var(--navy)' }}>
                      三、R02 → R03 高影响判断原文复核与研究纠偏记录
                    </h3>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>事件 ID</th>
                            <th>R02 原判断</th>
                            <th>改动原因（核对原文发现）</th>
                            <th>R03 新证据与直链</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.meta.r02_to_r03_corrections.map((cor) => (
                            <tr key={cor.event_id}>
                              <td><code>{cor.event_id}</code></td>
                              <td style={{ fontSize: '0.8rem' }}>{cor.original_r02_judgment}</td>
                              <td style={{ fontSize: '0.8rem' }}>{cor.change_reason}</td>
                              <td style={{ fontSize: '0.8rem' }}>
                                <div>{cor.new_primary_evidence}</div>
                                <a href={cor.evidence_url} target="_blank" rel="noreferrer">打开核验原文 ↗</a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 4. Pipeline Run History */}
                <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', color: 'var(--navy)' }}>
                  四、可追溯运行记录（每条「已更新」均对应下列真实 run_id）
                </h3>
                {data.pipeline_runs.map((run) => (
                  <div
                    key={run.run_id}
                    id={`run-${run.run_id}`}
                    className="event-card"
                    style={highlightedRunId === run.run_id ? { borderColor: '#2563eb', boxShadow: '0 0 0 2px rgba(37,99,235,0.22)' } : undefined}
                  >
                    <div className="event-card-top">
                      <div className="badge-row">
                        <span className={`badge ${run.status === 'success' ? 'badge-emerald' : run.status === 'partial_failure' ? 'badge-amber' : 'badge-rose'}`}>
                          {run.status_label}
                        </span>
                        <strong>{run.run_id}</strong>
                        {run.is_frozen_snapshot && <span className="badge badge-blue">固定快照</span>}
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                        启动：{run.started_at_et} · 完成：{run.completed_at_et} · 模式：{run.mode}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                      覆盖区间：{run.coverage_window} ｜ 新增 {run.events_added} · 更新 {run.events_updated} · 跳过/归并重复 {run.duplicates_skipped}
                    </div>
                    {run.llm_telemetry && (
                      <div className="callout callout-info" style={{ marginBottom: 8, padding: '8px 12px', fontSize: '0.79rem' }}>
                        <strong>脚本外调模型与 Token 记录：</strong>
                        模式 `{run.llm_telemetry.verification_mode}` · 模型 `{run.llm_telemetry.model}` · 推理强度 `{run.llm_telemetry.reasoning_effort}` · 调用 `{run.llm_telemetry.calls}` · Input `{run.llm_telemetry.input_tokens}` · Output `{run.llm_telemetry.output_tokens}`
                        {run.llm_telemetry.orchestration_note && (
                          <div><strong>整体 AI 核验说明：</strong>{run.llm_telemetry.orchestration_note}</div>
                        )}
                        {run.llm_telemetry.skipped_steps && run.llm_telemetry.skipped_steps.length > 0 && (
                          <div><strong>跳过步骤：</strong>{run.llm_telemetry.skipped_steps.join(' · ')}</div>
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {run.sources_checked.map((s) => (
                        <span key={s.name} className={`badge ${s.status === 'ok' ? 'badge-emerald' : 'badge-amber'}`}>
                          {s.name}: {s.status} (HTTP {s.http}){s.note ? ` — ${s.note}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
      </main>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="手机底部导航">
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'home' && !selectedEvent && !basketOpen ? 'active' : ''}`}
          onClick={() => {
            setBasketOpen(false);
            setSelectedEventId(null);
            setActiveTab('home');
          }}
        >
          <Sparkles size={18} />
          <span>晨报</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'explorer' && !selectedEvent && !basketOpen ? 'active' : ''}`}
          onClick={() => {
            setBasketOpen(false);
            setSelectedEventId(null);
            setActiveTab('explorer');
          }}
        >
          <Filter size={18} />
          <span>筛选</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'calendar' && !selectedEvent && !basketOpen ? 'active' : ''}`}
          onClick={() => {
            setBasketOpen(false);
            setSelectedEventId(null);
            setActiveTab('calendar');
          }}
        >
          <CalendarClock size={18} />
          <span>90天</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'runs' && !selectedEvent && !basketOpen ? 'active' : ''}`}
          onClick={() => {
            setBasketOpen(false);
            setSelectedEventId(null);
            setActiveTab('runs');
          }}
        >
          <Layers size={18} />
          <span>用量</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${basketOpen ? 'active' : ''}`}
          onClick={() => setBasketOpen(true)}
          id="mobile-btn-basket"
        >
          <BookmarkCheck size={18} />
          <span>简报篮({basketEvents.length})</span>
        </button>
      </nav>

      {/* Brief Basket Modal */}
      {basketOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="简报篮生成弹窗">
          <div className="modal-sheet">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">简报篮（已选 {basketEvents.length} 项 · 消耗 0 模型 Token）</h2>
                <p className="panel-sub">主管简报回答「谁采取什么行动」，MBA 笔记包含「可用证据讨论的问题」，均附原文与不确定性。</p>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setBasketOpen(false)} id="btn-close-basket">
                <X size={16} /> 关闭
              </button>
            </div>

            {basketEvents.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {basketEvents.map((ev) => (
                  <span key={ev.event_id} className="badge badge-blue">
                    {ev.event_id}: {ev.title_zh.slice(0, 26)}...
                    <button
                      type="button"
                      aria-label={`移除 ${ev.event_id}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginLeft: 4 }}
                      onClick={() => toggleBasket(ev.event_id)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setBasketIds([])}>
                  <Trash2 size={13} /> 清空
                </button>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <button
                type="button"
                className={`btn btn-sm ${basketMode === 'executive' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setBasketMode('executive')}
                id="btn-basket-exec"
              >
                主管简报（谁行动）
              </button>
              <button
                type="button"
                className={`btn btn-sm ${basketMode === 'mba' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setBasketMode('mba')}
                id="btn-basket-mba"
              >
                MBA 课堂笔记（讨论题）
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCopyMultiBrief}
                id="btn-copy-basket"
                disabled={basketEvents.length === 0}
              >
                {basketCopied ? <><Check size={14} /> 已复制</> : <><Copy size={14} /> 复制全部简报</>}
              </button>
            </div>

            <pre className="brief-box" id="basket-brief-output">{multiBriefText}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

const EventCardCompact: React.FC<{
  event: PharmaEvent;
  claims: WorkbenchPayload['claims'];
  inBasket: boolean;
  onToggleBasket: (id: string) => void;
  onOpen: (id: string) => void;
  onInspectRun: (runId: string) => void;
}> = ({ event, claims, inBasket, onToggleBasket, onOpen, onInspectRun }) => {
  const proof = getDirectProofLink(event, claims);
  return (
    <div className="event-card">
      <div className="event-card-top">
        <div className="badge-row">
          <span className="badge badge-blue">{getDeltaCategoryLabel(inferDeltaCategory(event))}</span>
          <span className={`badge ${getEvidenceBadgeClass(event.evidence_strength)}`}>{event.evidence_strength_label}</span>
          {event.is_effective_today && <span className="badge badge-emerald">今日生效</span>}
          {event.time_uncertainty && <span className="badge badge-rose">时间待核</span>}
          {event.last_updated_run_id && (
            <button
              type="button"
              className="trace-run-btn"
              onClick={() => onInspectRun(event.last_updated_run_id!)}
            >
              <Link2 size={10} /> {event.last_updated_run_id}
            </button>
          )}
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
          影响 {event.commercial_impact_score} · 紧迫 {event.urgency_score}
        </span>
      </div>
      <button type="button" className="event-title-btn" onClick={() => onOpen(event.event_id)}>
        {event.title_zh}
      </button>
      <p className="event-summary">{event.summary_2min}</p>
      <div className="event-meta-row">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span>事件日：{formatDateWithPrecision(event.dates.announcement_date, event.dates.announcement_date_precision)}</span>
          {proof.url && (
            <a href={proof.url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              核对原文 <ExternalLink size={12} />
            </a>
          )}
        </div>
        <button
          type="button"
          className={`btn btn-sm ${inBasket ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => onToggleBasket(event.event_id)}
        >
          {inBasket ? '✓ 已在简报篮' : '+ 加入简报'}
        </button>
      </div>
    </div>
  );
};

const EventCardFull: React.FC<{
  event: PharmaEvent;
  claims: WorkbenchPayload['claims'];
  inBasket: boolean;
  onToggleBasket: (id: string) => void;
  onOpen: (id: string) => void;
  onInspectRun: (runId: string) => void;
}> = ({ event, claims, inBasket, onToggleBasket, onOpen, onInspectRun }) => {
  const proof = getDirectProofLink(event, claims);
  return (
    <article className="event-card">
      <div className="event-card-top">
        <div className="badge-row">
          <span className="badge badge-slate">{event.event_id}</span>
          <span className="badge badge-blue">{getDeltaCategoryLabel(inferDeltaCategory(event))}</span>
          <span className={`badge ${getPolicyStatusBadgeClass(event.policy_status)}`}>{event.policy_status_label}</span>
          <span className={`badge ${getEvidenceBadgeClass(event.evidence_strength)}`}>{event.evidence_strength_label}</span>
          {event.merged_duplicate_count > 0 && (
            <span className="badge badge-slate">归并 {event.merged_duplicate_count} 篇</span>
          )}
          {event.time_uncertainty && <span className="badge badge-rose">时间待核</span>}
          {event.last_updated_run_id && (
            <button
              type="button"
              className="trace-run-btn"
              onClick={() => onInspectRun(event.last_updated_run_id!)}
            >
              <Link2 size={10} /> 已更新 · {event.last_updated_run_id}
            </button>
          )}
        </div>
        <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)', fontWeight: 600 }}>
          影响 {event.commercial_impact_score}/100 · 紧迫 {event.urgency_score}/100
        </span>
      </div>
      <button type="button" className="event-title-btn" onClick={() => onOpen(event.event_id)}>
        {event.title_zh}
      </button>
      <p className="event-summary">{event.summary_2min}</p>
      <div style={{ fontSize: '0.82rem', color: 'var(--navy)', marginBottom: 8 }}>
        <strong>旧→新变化：</strong>{event.delta_from_prior_state}
      </div>
      <div className="event-meta-row">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span>公告：{formatDateWithPrecision(event.dates.announcement_date, event.dates.announcement_date_precision)}</span>
          <span>更新：{formatDateWithPrecision(event.dates.substantive_change_date, event.dates.substantive_change_precision)}</span>
          <span>生效/目标：{formatDateWithPrecision(event.dates.effective_date, event.dates.effective_date_precision)}</span>
          {proof.url && (
            <a href={proof.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
              核对原文 ↗
            </a>
          )}
          {event.prior_baseline_url && (
            <a href={event.prior_baseline_url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
              旧版对照 ↗
            </a>
          )}
        </div>
        <button
          type="button"
          className={`btn btn-sm ${inBasket ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => onToggleBasket(event.event_id)}
        >
          {inBasket ? '✓ 已在简报篮' : '+ 加入简报'}
        </button>
      </div>
    </article>
  );
};
