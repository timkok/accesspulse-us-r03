/**
 * R03 Isolated Acceptance Tests:
 * - Test 3 (重复投递): Re-deliver the exact same batch twice, compare public count & revision count,
 *   and confirm frozen R01 (07:00 ET) & R02 (11:30 ET) snapshots still restore cleanly.
 * - Test 4 (来源故障 + 仅补缺口重检): Simulate one channel failure in isolated dir, confirm mobile gap
 *   visibility + retention of healthy sources + non-advancing last_full_success_et, then restore source
 *   and run retryGapOnly=true so only the failed channel is re-checked and last_full_success_et advances.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runDailyUpdate, restoreR02Snapshot } from '../pipeline/daily_update.mjs';
import { DATA_DIR, reconcileBatch, restoreFrozenSnapshot } from '../pipeline/ingest.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'accesspulse-r03-iso-'));
const dbCopy = path.join(tmpDir, 'workbench_db.json');
const hashCopy = path.join(tmpDir, 'source_hashes.json');

fs.copyFileSync(path.join(DATA_DIR, 'workbench_db.json'), dbCopy);
fs.copyFileSync(path.join(DATA_DIR, 'source_hashes.json'), hashCopy);

const out = {};

try {
  // === TEST 3: Exact Batch Replay Idempotency + R01/R02 Snapshot Restore Verification ===
  {
    const baseDb = JSON.parse(fs.readFileSync(dbCopy, 'utf8'));
    const batch = {
      sourceResults: [{ name: 'UHC Commercial PDF', status: 'ok', http: 200 }],
      events: [
        {
          event_id: 'EVT-REPLAY-R03',
          primary_event_id: 'EVT-REPLAY-R03',
          title: 'Replay Verification Event',
          title_zh: '重复投递验证事件',
          classification: 'new_development',
          delta_from_prior_state: 'Exact same batch payload',
          revision_summary: 'R03 replay test entry',
          source_id: 'SRC-REPLAY',
          dates: {
            announcement_date: '2026-12-01',
            announcement_date_precision: 'day',
            substantive_change_date: '2026-12-01',
            substantive_change_precision: 'day',
            effective_date: '2027-01-01',
            effective_date_precision: 'day',
          },
        },
      ],
      claims: [
        {
          claim_id: 'CLM-REPLAY-R03',
          event_id: 'EVT-REPLAY-R03',
          claim_text: 'Replay claim',
          epistemic_tag: 'fact',
          source_id: 'SRC-REPLAY',
          institution: 'CMS',
          document_title: 'Replay Doc',
          published_date: '2026-12-01',
          date_precision: 'day',
          locator: 'P1',
          direct_url: 'https://example.org/replay',
          access_status: 'verified_200',
          is_duplicate_reprint: false,
        },
      ],
    };

    const r1 = reconcileBatch(structuredClone(baseDb), batch, { nowEt: '2026-12-01T14:50:00-05:00', targetDateEt: '2026-12-01' });
    const countAfterFirst = r1.db.events.length;
    const revAfterFirst = r1.db.events.find((e) => e.event_id === 'EVT-REPLAY-R03').revision_history.length;

    const r2 = reconcileBatch(structuredClone(r1.db), batch, { nowEt: '2026-12-01T14:51:00-05:00', targetDateEt: '2026-12-01' });
    const countAfterSecond = r2.db.events.length;
    const revAfterSecond = r2.db.events.find((e) => e.event_id === 'EVT-REPLAY-R03').revision_history.length;

    assert.equal(countAfterFirst, baseDb.events.length + 1);
    assert.equal(countAfterSecond, countAfterFirst);
    assert.equal(revAfterSecond, revAfterFirst);
    assert.equal(r2.runRecord.events_added, 0);
    assert.equal(r2.runRecord.events_updated, 0);
    assert.equal(r2.runRecord.duplicates_skipped, 2);

    // Verify R01 & R02 fixed snapshots restore cleanly in isolated target paths
    const r01Snap = restoreFrozenSnapshot(path.join(tmpDir, 'r01_restored.json'));
    const r02Snap = restoreR02Snapshot(path.join(tmpDir, 'r02_restored.json'));
    assert.equal(r01Snap.events.length, 18);
    assert.equal(r01Snap.meta.cutoff_et, '2026-12-01T07:00:00-05:00');
    assert.equal(r02Snap.events.length, 21);
    assert.equal(r02Snap.meta.cutoff_et, '2026-12-01T11:30:00-05:00');

    out.test3_duplicate_delivery = {
      status: 'PASS',
      first_delivery_events: countAfterFirst,
      second_delivery_events: countAfterSecond,
      revision_count_before_replay: revAfterFirst,
      revision_count_after_replay: revAfterSecond,
      second_run_skipped: r2.runRecord.duplicates_skipped,
      r01_restored_events: r01Snap.events.length,
      r01_cutoff_et: r01Snap.meta.cutoff_et,
      r02_restored_events: r02Snap.events.length,
      r02_cutoff_et: r02Snap.meta.cutoff_et,
    };
  }

  // === TEST 4: Source Failure in Isolated Env -> Gap Visible -> Gap-Only Retry Recovery ===
  {
    const preDb = JSON.parse(fs.readFileSync(dbCopy, 'utf8'));
    const prevFullSuccess = preDb.meta.last_full_success_et;

    const failRun = await runDailyUpdate({
      dbPath: dbCopy,
      hashPath: hashCopy,
      syncPublic: false,
      simulateFailSource: 'Federal Register API (CMS/FDA)',
      mode: 'r03_isolated_fail_test',
      nowEt: '2026-12-01T14:52:00-05:00',
    });
    const failedDb = JSON.parse(fs.readFileSync(dbCopy, 'utf8'));

    assert.equal(failRun.status, 'partial_failure');
    assert.equal(failedDb.meta.last_full_success_et, prevFullSuccess);
    assert.ok(failedDb.meta.gap_summary.includes('Federal Register API (CMS/FDA)'));
    assert.equal(failedDb.events.length, preDb.events.length);

    // Recover failed source using retryGapOnly: true (only re-checks Federal Register API, skips healthy 7 sources)
    const recoverRun = await runDailyUpdate({
      dbPath: dbCopy,
      hashPath: hashCopy,
      syncPublic: false,
      retryGapOnly: true,
      mode: 'r03_isolated_gap_recovery',
      nowEt: '2026-12-01T14:53:00-05:00',
    });
    const recoveredDb = JSON.parse(fs.readFileSync(dbCopy, 'utf8'));
    assert.equal(recoverRun.status, 'success');
    assert.equal(recoveredDb.meta.last_full_success_et, '2026-12-01T14:53:00-05:00');
    const skippedHealthy = (recoverRun.llm_telemetry?.skipped_steps || []).filter((s) => s.includes('gap-only retry'));
    assert.ok(skippedHealthy.length === 7, `Expected 7 healthy sources retained, got ${skippedHealthy.length}`);

    out.test4_source_failure_and_gap_retry = {
      status: 'PASS',
      simulated_failed_source: 'Federal Register API (CMS/FDA)',
      fail_run_status: failRun.status,
      last_full_success_before_fail: prevFullSuccess,
      last_full_success_during_fail: failedDb.meta.last_full_success_et,
      gap_summary_during_fail: failedDb.meta.gap_summary,
      recovery_run_status: recoverRun.status,
      recovery_skipped_healthy_count: skippedHealthy.length,
      last_full_success_after_recovery: recoveredDb.meta.last_full_success_et,
    };
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

fs.mkdirSync(path.join(process.cwd(), 'qa'), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), 'qa', 'r03_isolation_results.json'), JSON.stringify(out, null, 2));
console.log('R03 ISOLATION TESTS:', JSON.stringify(out, null, 2));
