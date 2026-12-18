import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { NoteText, PrimaryButton } from '../../../components';
import { canSimulateStaff, simulateDecide, simulateRoute } from '../api/devTools';
import type { CaseMeasure, CaseStatus } from '../types';

type Props = { caseId: string; status: CaseStatus; onChanged: () => void };

const DECISIONS: { measure: Exclude<CaseMeasure, 'NONE'>; title: string }[] = [
  { measure: 'EXPLAIN', title: 'Test: quyết định · giải thích kết quả' },
  { measure: 'REFUND_REVIEW', title: 'Test: quyết định · chuyển Finance xem xét hoàn' },
  { measure: 'AMEND_REVIEW', title: 'Test: quyết định · yêu cầu bác sĩ review hiệu chỉnh' },
  { measure: 'HOLD', title: 'Test: quyết định · hold khoản phải trả' },
];

/** Chỉ bản mock: giả lập nhân viên hỗ trợ phân tuyến ca và công bố quyết định (việc app người dùng không làm được). */
export function StaffSimulator({ caseId, status, onChanged }: Props) {
  const tr = useTranslation();
  if (!canSimulateStaff() || status === 'DECIDED') return null;
  const run = (fn: () => void) => () => {
    fn();
    onChanged();
  };
  return (
    <>
      <NoteText>{tr('Bản thử nghiệm: các nút dưới giả lập thao tác phía nhân viên hỗ trợ.')}</NoteText>
      {status === 'RECEIVED' ? <PrimaryButton title="Test: phân tuyến ca" variant="ghost" onPress={run(() => simulateRoute(caseId))} /> : null}
      {DECISIONS.map((d) => (
        <PrimaryButton key={d.measure} title={d.title} variant="ghost" onPress={run(() => simulateDecide(caseId, d.measure))} />
      ))}
    </>
  );
}
