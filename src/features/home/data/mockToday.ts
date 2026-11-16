// Dữ liệu mẫu của prototype cho màn Hôm nay. TODO: thay bằng API khi backend có endpoint lịch thuốc/sức khỏe.
export type TodayDose = {
  id: string;
  name: string;
  time: string;
  instruction: string;
  confirmed: boolean;
};

export type TodaySummary = {
  doses: TodayDose[];
  healthRecordCount: number;
  remindersEnabled: boolean;
};

export const MOCK_TODAY_SUMMARY: TodaySummary = {
  doses: [{ id: 'med-a', name: 'Thuốc A', time: '08:00', instruction: 'Theo hướng dẫn bạn đã nhập', confirmed: false }],
  healthRecordCount: 2,
  remindersEnabled: false,
};
