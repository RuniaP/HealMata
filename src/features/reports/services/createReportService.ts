import type { HealthRecordDto } from '../../health/types';
import type { CreateReportInput, MedicineSummary, ReportAnalysis, ReportDto, ReportRange } from '../types';
import { addDays } from '../../../utils/dateTime';
import { analyzeRange, previousSummary, sourceRecordIds } from '../utils/reportAnalysis';
import { rangeFor } from '../utils/reportPeriods';
import type { ReportBlobStore } from './reportStorage';

export const ANALYZER_VERSION = 'on-device-1';
/** Số báo cáo tối đa lưu cho mỗi tài khoản (báo cáo cũ nhất bị xóa khi tạo thêm). */
export const MAX_SAVED_REPORTS = 10;
/** Báo cáo "đang xử lý" quá lâu mà không có lần chạy nào (ví dụ app bị tắt giữa chừng) thì coi là lỗi. */
export const STALE_PROCESSING_MS = 2 * 60 * 1000;

export type ReportDeps = {
  blobs: ReportBlobStore;
  /** Các bản ghi sức khỏe của hồ sơ trong khoảng ngày (gồm lượt hỏi đáp). */
  listRecords: (profileId: string, from: string, to: string) => Promise<HealthRecordDto[]>;
  /** Tóm tắt thuốc trong khoảng ngày (khi người dùng chọn thêm lịch thuốc). */
  medicineSummary?: (profileId: string, from: string, to: string) => Promise<MedicineSummary>;
  /** Phân tích do back-end tính (nếu có); không có thì phân tích trên máy. */
  remoteAnalysis?: (profileId: string, range: ReportRange) => Promise<ReportAnalysis>;
  now?: () => Date;
  newId?: () => string;
};

/** Báo cáo theo kỳ: tạo yêu cầu (đang xử lý), phân tích dữ liệu hỏi đáp trên máy, rồi lưu bản sẵn sàng. */
export function createReportService(deps: ReportDeps) {
  const now = () => (deps.now ? deps.now() : new Date());
  const inflight = new Map<string, Promise<void>>();
  const key = (acc: string, id: string) => `${acc}:${id}`;

  async function save(accountId: string, r: ReportDto) {
    await deps.blobs.put(accountId, r.id, JSON.stringify(r));
  }

  async function load(accountId: string, id: string): Promise<ReportDto | null> {
    const raw = await deps.blobs.get(accountId, id);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ReportDto;
    } catch {
      return null;
    }
  }

  /** Phân tích một kỳ (và kỳ liền trước) mà không lưu: dùng cho "Phân tích" và "Xem trước báo cáo". */
  async function analyze(input: CreateReportInput): Promise<Pick<ReportDto, 'analysis' | 'previous' | 'sourceRecordIds'>> {
    const { profileId, timezone, scope } = input;
    const range = { from: scope.from, to: scope.to, days: scope.days };
    const prevRange = rangeFor(scope.days, addDays(scope.from, -1));
    if (deps.remoteAnalysis) {
      const [current, a, p] = await Promise.all([deps.listRecords(profileId, range.from, range.to), deps.remoteAnalysis(profileId, range), deps.remoteAnalysis(profileId, prevRange)]);
      return { analysis: a, previous: previousSummary(p), sourceRecordIds: sourceRecordIds(current, range, timezone) };
    }
    const [current, previous] = await Promise.all([deps.listRecords(profileId, range.from, range.to), deps.listRecords(profileId, prevRange.from, prevRange.to)]);
    return {
      analysis: analyzeRange(current, range, timezone),
      previous: previousSummary(analyzeRange(previous, prevRange, timezone)),
      sourceRecordIds: sourceRecordIds(current, range, timezone),
    };
  }

  async function run(accountId: string, report: ReportDto, input: CreateReportInput) {
    try {
      const result = await analyze(input);
      const medicine = input.scope.medicines && deps.medicineSummary ? await deps.medicineSummary(input.profileId, input.scope.from, input.scope.to) : null;
      await save(accountId, { ...report, status: 'READY', ...result, medicine, error: undefined });
    } catch {
      await save(accountId, { ...report, status: 'FAILED', error: 'Chưa tạo được báo cáo. Hãy thử lại.' });
    }
  }

  async function create(accountId: string, input: CreateReportInput): Promise<ReportDto> {
    const report: ReportDto = {
      id: deps.newId ? deps.newId() : `RPT-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
      status: 'PROCESSING',
      profileId: input.profileId,
      ownerName: input.ownerName,
      timezone: input.timezone,
      createdAt: now().toISOString(),
      analyzer: ANALYZER_VERSION,
      scope: input.scope,
      analysis: null,
      previous: null,
      medicine: null,
      sourceRecordIds: [],
    };
    await save(accountId, report);
    // Giữ tối đa MAX_SAVED_REPORTS: bỏ các báo cáo cũ nhất (không bỏ báo cáo vừa tạo).
    const all = await listAll(accountId);
    for (const old of all.slice(MAX_SAVED_REPORTS)) await deps.blobs.remove(accountId, old.id);
    inflight.set(key(accountId, report.id), run(accountId, report, input).finally(() => inflight.delete(key(accountId, report.id))));
    return report;
  }

  async function listAll(accountId: string): Promise<ReportDto[]> {
    const out: ReportDto[] = [];
    for (const id of await deps.blobs.list(accountId)) {
      const r = await load(accountId, id);
      if (!r) continue;
      // PROCESSING không còn lần chạy nào (app bị tắt giữa chừng): đánh dấu lỗi để người dùng tạo lại.
      if (r.status === 'PROCESSING' && !inflight.has(key(accountId, id)) && now().getTime() - new Date(r.createdAt).getTime() > STALE_PROCESSING_MS) {
        const failed: ReportDto = { ...r, status: 'FAILED', error: 'Báo cáo chưa tạo xong. Hãy tạo lại.' };
        await save(accountId, failed);
        out.push(failed);
      } else out.push(r);
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  }

  return {
    create,
    analyze,
    list: listAll,
    get: load,
    remove: (accountId: string, id: string) => deps.blobs.remove(accountId, id),
    /** Xóa mọi báo cáo đã lưu của một tài khoản (xóa tài khoản). */
    removeAll: async (accountId: string) => {
      for (const id of await deps.blobs.list(accountId)) await deps.blobs.remove(accountId, id);
    },
    /** Chờ các lần phân tích đang chạy (dùng cho kiểm thử). */
    settled: async () => void (await Promise.all([...inflight.values()])),
  };
}

export type ReportService = ReturnType<typeof createReportService>;
