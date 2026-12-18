import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { NoteText, PrimaryButton } from '../../../components';
import { canSimulateDoctor, simulateAmendDocument, simulatePublishDocument, simulateServiceConfirmed } from '../api/devTools';

type Props = { bookingId: string; serviceConfirmed: boolean; published: boolean; onChanged: () => void };

/** Chỉ bản mock: giả lập các việc chỉ bác sĩ làm được (xác nhận dịch vụ, công bố, hiệu chỉnh tài liệu). */
export function DoctorSimulator({ bookingId, serviceConfirmed, published, onChanged }: Props) {
  const tr = useTranslation();
  if (!canSimulateDoctor()) return null;
  const run = (fn: (id: string) => void) => () => {
    fn(bookingId);
    onChanged();
  };
  return (
    <>
      <NoteText>{tr('Bản thử nghiệm: các nút dưới giả lập thao tác phía bác sĩ.')}</NoteText>
      {!serviceConfirmed ? <PrimaryButton title="Test: bác sĩ xác nhận dịch vụ" variant="ghost" onPress={run(simulateServiceConfirmed)} /> : null}
      {!published ? <PrimaryButton title="Test: bác sĩ công bố tài liệu" variant="ghost" onPress={run(simulatePublishDocument)} /> : <PrimaryButton title="Test: bác sĩ hiệu chỉnh tài liệu" variant="ghost" onPress={run(simulateAmendDocument)} />}
    </>
  );
}
