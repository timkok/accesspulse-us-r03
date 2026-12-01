import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GitCommit,
  History,
  Link2,
} from 'lucide-react';
import { ClaimRecord, PharmaEvent } from '../types';
import {
  buildBriefText,
  formatDateWithPrecision,
  getClassificationBadgeClass,
  getDeltaCategoryLabel,
  getDirectProofLink,
  getEvidenceBadgeClass,
  getPolicyStatusBadgeClass,
  inferDeltaCategory,
} from '../utils/workbenchLogic';

interface Props {
  event: PharmaEvent;
  claims: ClaimRecord[];
  inBasket: boolean;
  onToggleBasket: (eventId: string) => void;
  onBack: () => void;
  onInspectRun?: (runId: string) => void;
}

export const EventDetailView: React.FC<Props> = ({
  event,
  claims,
  inBasket,
  onToggleBasket,
  onBack,
  onInspectRun,
}) => {
  const [briefMode, setBriefMode] = useState<'executive' | 'mba'>('executive');
  const [copied, setCopied] = useState(false);

  const eventClaims = claims.filter((c) => c.event_id === event.event_id);
  const briefText = buildBriefText(event, claims, briefMode);
  const proof = getDirectProofLink(event, claims);
  const deltaCat = inferDeltaCategory(event);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = briefText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="detail-container" aria-label="事件深度核验详情">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-outline" onClick={onBack} id="btn-back-to-list">
            <ArrowLeft size={16} /> 返回列表（保留筛选）
          </button>
          <button
            type="button"
            className={`btn ${inBasket ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onToggleBasket(event.event_id)}
            id="btn-detail-toggle-basket"
          >
            {inBasket ? <><BookmarkCheck size={16} /> 已加入简报篮</> : <><BookmarkPlus size={16} /> 加入简报</>}
          </button>
          {proof.url && (
            <a
              href={proof.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
              id="detail-direct-proof-link"
            >
              核对原文（证明页/条款） <ExternalLink size={15} />
            </a>
          )}
          {event.prior_baseline_url && (
            <a
              href={event.prior_baseline_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
              id="detail-prior-baseline-link"
            >
              <History size={15} /> 旧版对照原文 <ExternalLink size={14} />
            </a>
          )}
        </div>
        <div className="badge-row">
          <span className="badge badge-blue">{getDeltaCategoryLabel(deltaCat)}</span>
          <span className={`badge ${getClassificationBadgeClass(event.classification)}`}>{event.classification_label}</span>
          <span className={`badge ${getPolicyStatusBadgeClass(event.policy_status)}`}>{event.policy_status_label}</span>
          <span className={`badge ${getEvidenceBadgeClass(event.evidence_strength)}`}>{event.evidence_strength_label}</span>
          {event.merged_duplicate_count > 0 && (
            <span className="badge badge-slate">已归并 {event.merged_duplicate_count} 篇重复/关联报道</span>
          )}
          {event.last_updated_run_id && onInspectRun && (
            <button
              type="button"
              className="badge badge-emerald"
              style={{ border: 'none', cursor: 'pointer' }}
              onClick={() => onInspectRun(event.last_updated_run_id!)}
            >
              <Link2 size={11} /> 已更新 · {event.last_updated_run_id}
            </button>
          )}
        </div>
      </div>

      <p style={{ margin: '0 0 4px', fontSize: '0.8rem', color: 'var(--text-soft)', fontWeight: 600 }}>
        {event.event_id} · 主事件 ID: {event.primary_event_id} · 商业影响 {event.commercial_impact_score}/100 · 紧迫度 {event.urgency_score}/100
      </p>
      <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem', color: 'var(--navy)' }}>{event.title_zh}</h2>
      <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'var(--text-soft)' }}>{event.title}</p>

      {/* Old -> New Quick Diff Box */}
      <div className="diff-box">
        <div className="diff-col diff-old">
          <div className="diff-label">旧条件 / 旧状态 (Prior Baseline)</div>
          <div>{event.old_state || event.analysis_chain.prior_state}</div>
          {event.prior_baseline_url && (
            <div style={{ marginTop: 8 }}>
              <a href={event.prior_baseline_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                查看旧版基线原文：{event.prior_baseline_label || '此前条款'} ↗
              </a>
            </div>
          )}
        </div>
        <div className="diff-col diff-new">
          <div className="diff-label">新条件 / 本次差异 (New State / Delta)</div>
          <div>{event.new_state || event.delta_from_prior_state}</div>
          {proof.url && (
            <div style={{ marginTop: 8 }}>
              <a href={proof.url} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                直达证明本次变化的原文（{proof.locator}）↗
              </a>
            </div>
          )}
        </div>
      </div>

      {(event.prep_owner || event.prep_action || event.executive_action) && (
        <div className="callout callout-today" style={{ marginTop: 10 }}>
          <strong>准备动作（谁在什么时候准备什么）：</strong>
          {event.executive_action ||
            `责任人：${event.prep_owner || event.impacted_entities.roles.join(' / ')} ｜ 目标时间：${formatDateWithPrecision(event.dates.effective_date, event.dates.effective_date_precision)} ｜ 动作：${event.prep_action || event.analysis_chain.next_verification_steps}`}
        </div>
      )}

      {event.time_uncertainty && (
        <div className="callout callout-warn" style={{ marginTop: 10 }}>
          <strong>时间不确定性说明：</strong> {event.time_uncertainty}
        </div>
      )}

      <div className="callout callout-info" style={{ marginTop: 10 }}>
        <strong>为什么值得看 / 排序理由：</strong> {event.why_now || event.ranking_rationale}
      </div>

      {/* Distinct 5-Date Precision & Scope Metadata */}
      <div className="table-wrap" style={{ marginBottom: 18 }}>
        <table>
          <thead>
            <tr>
              <th>公告日 (Announced)</th>
              <th>最早可证明公开时间</th>
              <th>事件日 / 实质变化日</th>
              <th>生效 / 目标日 (Effective)</th>
              <th>首次收录时间</th>
              <th>适用期 / 合同年度与渠道实体</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{formatDateWithPrecision(event.dates.announcement_date, event.dates.announcement_date_precision)}</td>
              <td>
                {formatDateWithPrecision(
                  event.dates.earliest_provable_public_time || event.dates.announcement_date,
                  event.dates.earliest_provable_public_precision || event.dates.announcement_date_precision
                )}
              </td>
              <td>{formatDateWithPrecision(event.dates.substantive_change_date, event.dates.substantive_change_precision)}</td>
              <td>
                <strong>{formatDateWithPrecision(event.dates.effective_date, event.dates.effective_date_precision)}</strong>
                {event.dates.comment_deadline && (
                  <div style={{ fontSize: '0.76rem', color: '#b45309' }}>意见截止: {event.dates.comment_deadline}</div>
                )}
              </td>
              <td>{event.dates.first_ingested_et || event.revision_history?.[0]?.timestamp_et || '见修订历史'}</td>
              <td>
                <div><strong>适用期：</strong>{event.dates.price_applicability_period} ({event.dates.contract_year})</div>
                <div><strong>渠道：</strong>{event.channels.join(' · ')}</div>
                <div><strong>计划/机构：</strong>{event.impacted_entities.payers.join(', ')}</div>
                <div><strong>产品：</strong>{event.impacted_entities.products.join(', ')}</div>
                <div><strong>角色：</strong>{event.impacted_entities.roles.join(' · ')}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 6-Step Analytical Chain */}
      <h3 style={{ margin: '18px 0 8px', fontSize: '1.05rem', color: 'var(--navy)' }}>
        六步可追溯商业分析链（原始事实 → 此前状态 → 本次差异 → 影响对象与机制 → 商业含义 → 下一步核查）
      </h3>
      <div className="chain-grid">
        <div className="chain-step">
          <h4>1. 原始事实 (Raw Facts)</h4>
          <p>{event.analysis_chain.raw_facts}</p>
        </div>
        <div className="chain-step">
          <h4>2. 此前状态 (Prior Baseline)</h4>
          <p>{event.analysis_chain.prior_state}</p>
        </div>
        <div className="chain-step">
          <h4>3. 本次差异 (Key Delta)</h4>
          <p>{event.analysis_chain.key_delta}</p>
        </div>
        <div className="chain-step">
          <h4>4. 影响对象与机制（渠道 &amp; 角色）</h4>
          <p>{event.analysis_chain.affected_mechanisms_and_roles}</p>
        </div>
        <div className="chain-step">
          <h4>5. 商业含义 (Commercial Implications)</h4>
          <p>{event.analysis_chain.commercial_implications}</p>
        </div>
        <div className="chain-step">
          <h4>6. 建议核查的下一步 (Next Verification)</h4>
          <p>{event.analysis_chain.next_verification_steps}</p>
        </div>
      </div>

      {/* Uncertainties & Conflict Check */}
      <div className="callout callout-warn" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6 }}>
          <AlertTriangle size={16} /> 哪件事还不能下结论？（证据缺口与不确定性评估）
        </div>
        <div><strong>已知事实：</strong>{event.uncertainties.known_facts}</div>
        <div><strong>具体缺哪份证据：</strong>{event.uncertainties.missing_evidence}</div>
        <div><strong>会影响哪项商业判断：</strong>{event.uncertainties.affected_decisions}</div>
        <div><strong>下一步该查哪里：</strong>{event.uncertainties.next_institution_and_doc}</div>
        {event.uncertainties.source_conflict_note && (
          <div style={{ marginTop: 4 }}><strong>来源冲突 / 纠偏说明：</strong>{event.uncertainties.source_conflict_note}</div>
        )}
      </div>

      {/* Claim-by-Claim Source Verification (responsive cards on mobile, table on desktop) */}
      <h3 style={{ margin: '18px 0 8px', fontSize: '1.05rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <FileText size={17} /> 逐项主张与原文定位核验（Claims &amp; Source Locators）
      </h3>
      <div className="claims-mobile-cards">
        {eventClaims.map((c) => (
          <div key={c.claim_id} className="event-card">
            <div className="event-card-top">
              <div className="badge-row">
                <span className="badge badge-slate">{c.claim_id}</span>
                <span className={`badge ${c.epistemic_tag === 'fact' ? 'badge-emerald' : c.epistemic_tag === 'inference' ? 'badge-violet' : 'badge-amber'}`}>
                  {c.epistemic_tag === 'fact' ? '事实 Fact' : c.epistemic_tag === 'inference' ? '推断 Inference' : '待核实 Open'}
                </span>
                <span className={`badge ${c.access_status === 'verified_200' ? 'badge-emerald' : 'badge-amber'}`}>
                  {c.access_status === 'verified_200' ? '200 原文直读' : '403 WAF·交叉印证'}
                </span>
                {c.is_duplicate_reprint && <span className="badge badge-slate">已归并转载</span>}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
                {formatDateWithPrecision(c.published_date, c.date_precision)}
              </span>
            </div>
            <div style={{ fontSize: '0.84rem', marginBottom: 6 }}>{c.claim_text}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>
              <strong>{c.institution}</strong> · {c.document_title}
              <div><strong>原文定位：</strong>{c.locator}</div>
            </div>
            <a href={c.direct_url} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              打开证明原文 <ExternalLink size={13} />
            </a>
          </div>
        ))}
      </div>

      <div className="table-wrap claims-desktop-table" style={{ marginBottom: 18 }}>
        <table>
          <thead>
            <tr>
              <th>ID &amp; 性质</th>
              <th>关键主张</th>
              <th>机构 &amp; 文件标题</th>
              <th>发布日(精度)</th>
              <th>章节 / 页码 / 行定位</th>
              <th>原文链接</th>
            </tr>
          </thead>
          <tbody>
            {eventClaims.map((c) => (
              <tr key={c.claim_id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{c.claim_id}</div>
                  <span className={`badge ${c.epistemic_tag === 'fact' ? 'badge-emerald' : c.epistemic_tag === 'inference' ? 'badge-violet' : 'badge-amber'}`}>
                    {c.epistemic_tag === 'fact' ? '事实 Fact' : c.epistemic_tag === 'inference' ? '推断 Inference' : '待核实 Open'}
                  </span>
                  {c.is_duplicate_reprint && (
                    <div style={{ marginTop: 4 }}>
                      <span className="badge badge-slate">已归并转载</span>
                    </div>
                  )}
                </td>
                <td>{c.claim_text}</td>
                <td>
                  <strong>{c.institution}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{c.document_title}</div>
                </td>
                <td>{formatDateWithPrecision(c.published_date, c.date_precision)}</td>
                <td>
                  <div>{c.locator}</div>
                  <span className={`badge ${c.access_status === 'verified_200' ? 'badge-emerald' : 'badge-amber'}`} style={{ marginTop: 4 }}>
                    {c.access_status === 'verified_200' ? '200 原文直读' : '403 WAF·交叉印证'}
                  </span>
                </td>
                <td>
                  <a href={c.direct_url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    打开原文 <ExternalLink size={13} />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Revision History */}
      <h3 style={{ margin: '18px 0 8px', fontSize: '1.05rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <GitCommit size={17} /> 修订历史、研究纠偏与归并记录 (Revision History)
      </h3>
      <div className="table-wrap" style={{ marginBottom: 18 }}>
        <table>
          <thead>
            <tr>
              <th>修订 ID</th>
              <th>美东时间 (ET)</th>
              <th>变更类型</th>
              <th>说明（含 R02→R03 纠偏依据）</th>
              <th>来源 ID</th>
            </tr>
          </thead>
          <tbody>
            {event.revision_history.map((r) => (
              <tr key={r.revision_id}>
                <td><code>{r.revision_id}</code></td>
                <td>{r.timestamp_et}</td>
                <td><span className="badge badge-slate">{r.change_type}</span></td>
                <td>{r.summary}</td>
                <td><code>{r.source_id}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Single-Event Brief Generator (0 tokens) */}
      <div className="panel" style={{ background: '#f8fafc' }}>
        <div className="panel-header" style={{ marginBottom: 10 }}>
          <div>
            <h3 className="panel-title">带走简报 / Rutgers MBA 课堂笔记（消耗 0 模型 Token）</h3>
            <p className="panel-sub">主管简报回答「谁需要采取什么行动」；课堂笔记提出「可用证据讨论的问题」，均带原文、日期与不确定性。</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${briefMode === 'executive' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setBriefMode('executive')}
              id="btn-detail-brief-exec"
            >
              主管简报（谁行动）
            </button>
            <button
              type="button"
              className={`btn ${briefMode === 'mba' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setBriefMode('mba')}
              id="btn-detail-brief-mba"
            >
              MBA 课堂笔记（讨论题）
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCopy} id="btn-copy-brief">
              {copied ? <><Check size={15} /> 已复制</> : <><Copy size={15} /> 复制文本</>}
            </button>
          </div>
        </div>
        <pre className="brief-box" id="brief-output">{briefText}</pre>
      </div>
    </section>
  );
};
