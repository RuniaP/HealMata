const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');
const original = Module._load;
const calls = [];
const session = { session_id: 's1', status: 'DRAFT', version: 2, answered_count: 0, total_active_questions: 1, ready_for_review: false, next_question: { question_id: 'q1', prompt: 'How are you?', input_type: 'single', options: [{ code: 'good', label: 'Good' }] }, answers: [] };
const detail = { report_id: 'r1', status: 'READY', period_days: 7, from_date: '2026-01-01', to_date: '2026-01-07', timezone: 'UTC', created_at: '2026-01-07', sections: { overview: { summary: 'Server-generated text.', key_focus: 'Focus' }, signals_and_cooccurring_factors: [], tracking_plan: { next_7_days: [], longer_term: [] }, specialist_next_steps: { discussion_questions: [], disclaimer: 'Original disclaimer' } } };
const apiClient = {
  post: async (path, body, options) => { calls.push({ path, locale: body.locale, body, options }); return path.endsWith('/reports') ? { report_id: 'r1' } : session; },
  get: async (path, options) => {
    calls.push({ path, locale: options.query.locale, options });
    if (path.endsWith('/reports/r1')) return detail;
    if (path.endsWith('/analysis')) return { coverage: { answered_days: 0, checkin_count: 0 }, summary_stats: { avg_sleep_hours: null, symptom_with_high_stress_days: 0 }, symptom_days: [], tracking_score: {}, daily_series: [] };
    if (path.includes('/health-records/')) return { id: 'h1', record_type: 'CHECKIN', metric_type: 'CHECKIN', source: 'SELF_REPORTED', recorded_for_at: '2026-01-07', version: 1, answers: [] };
    return session;
  },
};
Module._load = function (request, parent, ...rest) {
  if (request === 'expo-secure-store') return { getItemAsync: async () => null, setItemAsync: async () => {} };
  if (request.endsWith('/services/apiClient')) return { apiClient, createIdempotencyKey: () => 'key' };
  if (request.endsWith('/services/tokenStorageService')) return { tokenStorageService: { getAccessToken: async () => 'test-token' } };
  if (request.endsWith('/stores/authStore')) return { useAuthStore: { getState: () => ({ currentUser: { activeProfileId: 'p1', profiles: [{ profileId: 'p1', displayName: 'Example' }] } }) } };
  return original.call(this, request, parent, ...rest);
};
const { selectLanguage } = require('../src/i18n/language.ts');
const { groupCheckinApi } = require('../src/features/health/api/groupCheckinApi.ts');
const { groupHealthApi } = require('../src/features/health/api/groupHealthApi.ts');
const { getServerAnalysis } = require('../src/features/reports/services/groupAnalysisApi.ts');
const { createGroupReportService } = require('../src/features/reports/services/groupReportService.ts');
const { useGroupCheckinStore } = require('../src/features/health/stores/groupCheckinStore.ts');
Module._load = original;
const scope = { from: '2026-01-01', to: '2026-01-07', days: 7, medicines: false };
test('Requests use selected locale in both directions, preserve answer codes and server AI text', async () => {
  const service = createGroupReportService({ blobs: { get: async () => null } });
  for (const locale of ['vi', 'en', 'vi']) {
    calls.length = 0;
    await selectLanguage(locale);
    await groupCheckinApi.create('p1');
    await groupCheckinApi.get('p1', 's1');
    await groupCheckinApi.answer('p1', 's1', { question_id: 'q1', answer_code: 'good', skipped: false, expected_version: 2 });
    await groupCheckinApi.submit('p1', 's1', { expected_version: 2, reported_at: '2026-01-07T00:00:00Z' });
    await groupHealthApi.getRecord('p1', 'h1');
    await getServerAnalysis('p1', scope);
    await service.create('a1', { profileId: 'p1', ownerName: 'Example', timezone: 'UTC', scope });
    const report = await service.get('a1', 'r1');
    assert.equal(calls.length, 8);
    assert.ok(calls.every(call => call.locale === locale));
    assert.equal(calls[2].body.answer_code, 'good');
    assert.equal(calls[2].body.expected_version, 2);
    assert.equal(report.ai.summary, detail.sections.overview.summary);
    assert.equal(report.ai.disclaimer, detail.sections.specialist_next_steps.disclaimer);
  }
});
test('Refreshing the same session changes locale without losing previous question or session id', () => {
  const store = useGroupCheckinStore.getState();
  store.set('a1|p1', session, 'vi');
  const next = { ...session, version: 3, next_question: { ...session.next_question, question_id: 'q2' } };
  store.set('a1|p1', next, 'en');
  const item = useGroupCheckinStore.getState().entries['a1|p1'];
  assert.equal(item.session.session_id, 's1');
  assert.equal(item.locale, 'en');
  assert.equal(item.questionLocales.q1, 'vi');
  assert.equal(item.questionLocales.q2, 'en');
  store.set('a1|p1', { ...session, session_id: 's2' }, 'en');
  assert.equal(useGroupCheckinStore.getState().entries['a1|p1'].questions.q2, undefined);
});
