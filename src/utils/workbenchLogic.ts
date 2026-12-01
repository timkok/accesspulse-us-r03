import { ClaimRecord, DeltaCategory, FilterState, PharmaEvent } from '../types';

export const DEFAULT_FILTERS: FilterState = {
  q: '',
  windowScope: 'all',
  classification: 'all',
  topic: 'all',
  policyStatus: 'all',
  evidenceStrength: 'all',
  company: 'all',
  product: 'all',
  payer: 'all',
  role: 'all',
  dateFilter: '',
  sortBy: 'priority',
};

export function formatDateWithPrecision(dateStr: string | null | undefined, precision?: string): string {
  if (!dateStr) return '未披露 / N/A';
  if (precision === 'month') return `${dateStr.slice(0, 7)}（仅月精度）`;
  if (precision === 'datetime_et') return `${dateStr}（美东时刻核验）`;
  return dateStr;
}

export function getClassificationBadgeClass(cls: string): string {
  switch (cls) {
    case 'new_development':
      return 'badge-blue';
    case 'substantive_update':
      return 'badge-violet';
    case 'needs_verification':
      return 'badge-amber';
    case 'duplicate_only':
      return 'badge-slate';
    default:
      return 'badge-emerald';
  }
}

export function getPolicyStatusBadgeClass(status: string): string {
  switch (status) {
    case 'effective_today':
      return 'badge-emerald';
    case 'finalized':
      return 'badge-blue';
    case 'proposed':
      return 'badge-amber';
    case 'withdrawn':
    case 'court_order_paused':
      return 'badge-rose';
    default:
      return 'badge-amber';
  }
}

export function getEvidenceBadgeClass(strength: string): string {
  if (strength === 'strong_primary') return 'badge-emerald';
  if (strength === 'moderate_corroborated') return 'badge-amber';
  return 'badge-rose';
}

export function inferDeltaCategory(e: PharmaEvent): DeltaCategory {
  if (e.delta_category) return e.delta_category;
  if (e.classification === 'duplicate_only') return 'duplicate_merged';
  if (e.classification === 'substantive_update') return 'substantive_revision';
  if (e.classification === 'needs_verification') return 'pending_verification';
  if (e.classification === 'baseline_policy' || e.window_bucket === 'pre_window_baseline') return 'backfill';
  return 'new_event';
}

export function getDeltaCategoryLabel(cat: DeltaCategory): string {
  switch (cat) {
    case 'new_event':
      return '新事件';
    case 'substantive_revision':
      return '实质修订';
    case 'backfill':
      return '旧事补录/基线';
    case 'duplicate_merged':
      return '重复报道';
    case 'pending_verification':
      return '待核实线索';
  }
}

export function getDirectProofLink(event: PharmaEvent, claims: ClaimRecord[]): { url: string | null; locator: string } {
  if (event.proof_url) {
    return { url: event.proof_url, locator: event.proof_locator || '直达证明变化页面/条款' };
  }
  const evClaims = claims.filter((c) => c.event_id === event.event_id && !c.is_duplicate_reprint);
  const preferred = evClaims.find((c) => c.access_status === 'verified_200') || evClaims[0];
  if (!preferred) return { url: null, locator: '暂无公开直链' };
  return { url: preferred.direct_url, locator: preferred.locator };
}

/** Check if an event qualifies as Today's News for targetDateEt (YYYY-MM-DD). */
export function qualifiesAsTodayNews(e: PharmaEvent, targetDateEt = '2026-12-01'): boolean {
  if (e.classification === 'duplicate_only') return false;
  if (e.window_bucket === 'pre_window_baseline' && (e.dates.substantive_change_date || '').slice(0, 10) !== targetDateEt) {
    return false;
  }
  const annPrec = e.dates.announcement_date_precision;
  const subPrec = e.dates.substantive_change_precision;
  const annDay = (e.dates.announcement_date || '').slice(0, 10);
  const subDay = (e.dates.substantive_change_date || '').slice(0, 10);
  if ((annPrec === 'day' || annPrec === 'datetime_et') && annDay === targetDateEt) {
    return true;
  }
  if (
    e.classification === 'substantive_update' &&
    (subPrec === 'day' || subPrec === 'datetime_et') &&
    subDay === targetDateEt
  ) {
    return true;
  }
  return false;
}

export function filterAndSortEvents(
  events: PharmaEvent[],
  claims: ClaimRecord[],
  filters: FilterState,
  targetDateEt = '2026-12-01'
): PharmaEvent[] {
  const q = filters.q.trim().toLowerCase();

  const filtered = events.filter((e) => {
    if (filters.windowScope === 'today_new' && !qualifiesAsTodayNews(e, targetDateEt)) return false;
    if (filters.windowScope === 'past_7d' && !e.is_in_7d_window) return false;
    if (filters.windowScope === 'effective_today' && !e.is_effective_today) return false;
    if (filters.windowScope === 'upcoming_90d' && !e.is_in_90d_calendar) return false;
    if (filters.windowScope === 'pre_window' && e.window_bucket !== 'pre_window_baseline') return false;

    if (filters.classification !== 'all' && e.classification !== filters.classification) return false;
    if (filters.topic !== 'all' && !e.topics.includes(filters.topic)) return false;
    if (filters.policyStatus !== 'all' && e.policy_status !== filters.policyStatus) return false;
    if (filters.evidenceStrength !== 'all' && e.evidence_strength !== filters.evidenceStrength) return false;
    if (filters.company !== 'all' && !e.impacted_entities.companies.includes(filters.company)) return false;
    if (filters.product !== 'all' && !e.impacted_entities.products.includes(filters.product)) return false;
    if (filters.payer !== 'all' && !e.impacted_entities.payers.includes(filters.payer)) return false;
    if (filters.role !== 'all' && !e.impacted_entities.roles.includes(filters.role)) return false;

    if (filters.dateFilter.trim()) {
      const df = filters.dateFilter.trim();
      const hitDate =
        (e.dates.announcement_date || '').includes(df) ||
        (e.dates.substantive_change_date || '').includes(df) ||
        (e.dates.effective_date || '').includes(df) ||
        (e.dates.comment_deadline || '').includes(df);
      if (!hitDate) return false;
    }

    if (q) {
      const eventClaims = claims.filter((c) => c.event_id === e.event_id);
      const haystack = [
        e.event_id,
        e.title,
        e.title_zh,
        e.summary_2min,
        e.delta_from_prior_state,
        e.old_state || '',
        e.new_state || '',
        e.prep_action || '',
        e.executive_action || '',
        e.topics.join(' '),
        e.channels.join(' '),
        e.impacted_entities.companies.join(' '),
        e.impacted_entities.products.join(' '),
        e.impacted_entities.payers.join(' '),
        e.analysis_chain.raw_facts,
        e.analysis_chain.commercial_implications,
        ...eventClaims.map((c) => `${c.document_title} ${c.institution} ${c.claim_text} ${c.locator}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (filters.sortBy === 'impact') return b.commercial_impact_score - a.commercial_impact_score;
    if (filters.sortBy === 'urgency') return b.urgency_score - a.urgency_score;
    if (filters.sortBy === 'announcement_date') {
      return (b.dates.substantive_change_date || b.dates.announcement_date).localeCompare(
        a.dates.substantive_change_date || a.dates.announcement_date
      );
    }
    if (filters.sortBy === 'effective_date') {
      return (a.dates.effective_date || '9999-12-31').localeCompare(b.dates.effective_date || '9999-12-31');
    }
    const scoreA = a.commercial_impact_score * 0.55 + a.urgency_score * 0.45;
    const scoreB = b.commercial_impact_score * 0.55 + b.urgency_score * 0.45;
    return scoreB - scoreA;
  });
  return sorted;
}

export function getActiveFilterChips(filters: FilterState): { key: keyof FilterState; label: string }[] {
  const chips: { key: keyof FilterState; label: string }[] = [];
  if (filters.q) chips.push({ key: 'q', label: `关键词: "${filters.q}"` });
  if (filters.windowScope !== 'all') chips.push({ key: 'windowScope', label: `时间范围: ${filters.windowScope}` });
  if (filters.classification !== 'all') chips.push({ key: 'classification', label: `进展分类: ${filters.classification}` });
  if (filters.topic !== 'all') chips.push({ key: 'topic', label: `主题: ${filters.topic}` });
  if (filters.policyStatus !== 'all') chips.push({ key: 'policyStatus', label: `政策状态: ${filters.policyStatus}` });
  if (filters.evidenceStrength !== 'all') chips.push({ key: 'evidenceStrength', label: `证据强度: ${filters.evidenceStrength}` });
  if (filters.company !== 'all') chips.push({ key: 'company', label: `公司: ${filters.company}` });
  if (filters.product !== 'all') chips.push({ key: 'product', label: `产品: ${filters.product}` });
  if (filters.payer !== 'all') chips.push({ key: 'payer', label: `Payer: ${filters.payer}` });
  if (filters.role !== 'all') chips.push({ key: 'role', label: `角色: ${filters.role}` });
  if (filters.dateFilter) chips.push({ key: 'dateFilter', label: `日期: ${filters.dateFilter}` });
  return chips;
}

export function buildBriefText(
  event: PharmaEvent,
  claims: ClaimRecord[],
  mode: 'executive' | 'mba'
): string {
  const primaryClaims = claims.filter((c) => c.event_id === event.event_id && !c.is_duplicate_reprint);
  const sourcesBlock = primaryClaims
    .map(
      (c, i) =>
        `  [${i + 1}] ${c.institution} | ${c.document_title} (${formatDateWithPrecision(c.published_date, c.date_precision)}) | 定位: ${c.locator} | ${c.direct_url}`
    )
    .join('\n');
  const proof = getDirectProofLink(event, claims);
  const priorLine = event.prior_baseline_url
    ? `  [旧版对照] ${event.prior_baseline_label || '此前版本原文'} | ${event.prior_baseline_url}\n`
    : '';

  const ownerRole = event.prep_owner || event.impacted_entities.roles.slice(0, 2).join(' / ');
  const effStr = formatDateWithPrecision(event.dates.effective_date, event.dates.effective_date_precision);
  const execAction =
    event.executive_action ||
    `请 ${ownerRole} 在 ${effStr}（或截止日前）完成：${event.prep_action || event.analysis_chain.next_verification_steps}`;

  const defaultMbaQuestion = `如果你负责 ${event.impacted_entities.roles[0] || 'Market Access'} 的工作，结合当前「${event.uncertainties.missing_evidence}」这一证据缺口，在调整 ${event.impacted_entities.products.slice(0, 2).join('/')} 的商业资源与准入策略前，还必须取得哪两项可直接核验的实证数据？`;
  const mbaQuestion = event.mba_discussion_question || defaultMbaQuestion;

  if (mode === 'executive') {
    return `【主管 2 分钟简报｜${event.event_id}】
标题：${event.title_zh}
状态：${event.classification_label} · ${event.policy_status_label} · 证据强度：${event.evidence_strength_label}
5 类时间口径：
- 公告日：${formatDateWithPrecision(event.dates.announcement_date, event.dates.announcement_date_precision)}
- 最早可证明公开时间：${formatDateWithPrecision(event.dates.earliest_provable_public_time || event.dates.announcement_date, event.dates.earliest_provable_public_precision || event.dates.announcement_date_precision)}
- 事件日/实质变化日：${formatDateWithPrecision(event.dates.substantive_change_date, event.dates.substantive_change_precision)}
- 生效/目标日：${effStr}｜适用期：${event.dates.price_applicability_period}
- 首次收录：${event.dates.first_ingested_et || event.revision_history?.[0]?.timestamp_et || '见修订历史'}${event.time_uncertainty ? `\n- 时间不确定性：${event.time_uncertainty}` : ''}
适用渠道：${event.channels.join(' / ')}｜受影响计划/机构：${event.impacted_entities.payers.join(' / ')}

0) 谁需要采取什么行动（Action Owner & Required Action）：
- 责任角色与动作：${execAction}

1) 旧状态 → 新状态（具体改了什么）：
- 旧状态：${event.old_state || event.analysis_chain.prior_state}
- 新状态：${event.new_state || event.delta_from_prior_state}

2) 商业与准入影响（事实与推断分离）：
- ${event.analysis_chain.affected_mechanisms_and_roles}
- ${event.analysis_chain.commercial_implications}

3) 关键不确定性与缺口：
- 仍缺证据：${event.uncertainties.missing_evidence}
- 影响判断：${event.uncertainties.affected_decisions}
- 下一步核查：${event.uncertainties.next_institution_and_doc}

4) 直达核对原文与旧版对照：
  [核心证据页/条款] ${proof.locator} | ${proof.url || '见下方来源'}
${priorLine}${sourcesBlock}`;
  }

  return `【Rutgers MBA 课堂案例笔记｜Pharmaceutical Management & Marketing｜${event.event_id}】
Case Title: ${event.title}
中文摘要：${event.title_zh}
Commercial Impact / Urgency: ${event.commercial_impact_score}/100 · ${event.urgency_score}/100
Channels & Lifecycle Context: ${event.channels.join(', ')} | Contract Year: ${event.dates.contract_year}
Key Dates: Announced ${formatDateWithPrecision(event.dates.announcement_date, event.dates.announcement_date_precision)} | Effective ${effStr}

■ Strategic Framing (旧状态 → 新状态):
- Old State: ${event.old_state || event.analysis_chain.prior_state}
- New State: ${event.new_state || event.analysis_chain.key_delta}

■ Evidence-Based Discussion Question (可用证据讨论的核心问题):
- 讨论题：${mbaQuestion}
- 所需关键验证证据：${event.uncertainties.missing_evidence}（下一步核查：${event.uncertainties.next_institution_and_doc}）

■ Market Access, GTN & Brand Positioning Takeaways:
- Channel & Stakeholder Mechanics: ${event.analysis_chain.affected_mechanisms_and_roles}
- Commercial Implication (Inference): ${event.analysis_chain.commercial_implications}
- Guardrail / Non-Extrapolation Note: 区分 FDA 批准、实际供货、保险覆盖与患者自付；区分具体计划/合同层条款与母公司公告，不直接跨渠道或跨支付方外推。

■ Primary Sources, Direct Proof & Prior Baseline:
  [核心证明定位] ${proof.locator} | ${proof.url || '见下方'}
${priorLine}${sourcesBlock}`;
}

export function buildMultiBriefText(
  selectedEvents: PharmaEvent[],
  claims: ClaimRecord[],
  mode: 'executive' | 'mba',
  cutoffEt: string
): string {
  if (selectedEvents.length === 0) {
    return '简报篮为空。请在列表中点击「+ 加入简报」选择事件后一键生成。';
  }
  const header =
    mode === 'executive'
      ? `AccessPulse US｜团队早会主管简报（共 ${selectedEvents.length} 项重点｜资料截止：${cutoffEt}｜0 LLM Token 模板生成）\n${'='.repeat(64)}\n\n`
      : `AccessPulse US｜Rutgers MBA Pharmaceutical Management & Marketing 课堂案例笔记汇编（共 ${selectedEvents.length} 项｜资料截止：${cutoffEt}｜0 LLM Token）\n${'='.repeat(64)}\n\n`;
  return header + selectedEvents.map((ev) => buildBriefText(ev, claims, mode)).join('\n\n' + '-'.repeat(64) + '\n\n');
}
