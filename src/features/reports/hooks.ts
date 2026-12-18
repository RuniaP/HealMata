import { useLanguage } from '../../i18n/language';
import { useCallback } from 'react';
import { useFocusResource } from '../../hooks/useFocusResource';
import { todayDateString } from '../../utils/dateTime';
import { useActiveProfile, useCurrentUser } from '../auth';
import { reportService } from './services/reportService';
import type { ReportDto } from './types';
import { rangeFor } from './utils/reportPeriods';

/** Phân tích (chưa lưu) của kỳ `days` ngày kết thúc hôm nay, cho hồ sơ đang xem. */
export function useReportPreview(days: number) {
  const language = useLanguage((s) => s.language);
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const loader = useCallback(async (): Promise<Pick<ReportDto, 'analysis' | 'previous' | 'medicine'>> => {
    const r = await reportService.analyze({ profileId: profileId as string, ownerName: profile?.displayName ?? '', timezone: tz, scope: { ...rangeFor(days, todayDateString()), medicines: false } });
    return { analysis: r.analysis, previous: r.previous, medicine: null };
  }, [profileId, profile?.displayName, tz, days, language]);
  return useFocusResource(loader, { enabled: !!profileId, mapError: () => 'Chưa tạo được phân tích. Hãy thử lại.' });
}

/** Một báo cáo đã lưu của tài khoản đang đăng nhập. */
export function useSavedReport(reportId: string) {
  const language = useLanguage((s) => s.language);
  const accountId = useCurrentUser()?.accountId ?? null;
  const loader = useCallback(async () => {
    const r = await reportService.get(accountId as string, reportId);
    if (!r) throw new Error('NOT_FOUND');
    return r;
  }, [accountId, reportId, language]);
  return useFocusResource(loader, { enabled: !!accountId, mapError: (e) => (e instanceof Error && e.message === 'NOT_FOUND' ? 'Không tìm thấy báo cáo này.' : 'Chưa tải được báo cáo. Hãy thử lại.') });
}
