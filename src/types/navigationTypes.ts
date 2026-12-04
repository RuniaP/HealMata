import type { NavigatorScreenParams } from '@react-navigation/native';

import type { HealthMeasureDraft } from '../features/health/types';
import type { InviteDraft } from '../features/family/types';
import type { MedicationDraft } from '../features/medication/types';

export type SocialProvider = 'Google' | 'Facebook';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
  VerifyEmail: { email: string };
  RecoverAccount: undefined;
  ResetPassword: { email: string };
  LinkAccount: { provider: SocialProvider };
  /** Theo dõi yêu cầu xóa tài khoản sau khi phiên đã bị khóa (HM-SCR-21). */
  DeletionStatus: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Medication: undefined;
  Health: undefined;
  Family: undefined;
  Account: undefined;
};

export type AppStackParamList = {
  FirstSetup: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  /** Lời nhắc thuốc (HM-SCR-18). */
  Notification: undefined;
  ReminderPlan: undefined;
  /** Đồng bộ dữ liệu (HM-SCR-38) và xung đột (HM-STA-05). */
  /** Việc chăm sóc và bàn giao (Flow 11). */
  CareWorkList: undefined;
  CareWorkCreate: undefined;
  CareWorkInvite: { taskId: string };
  CareWorkDetail: { taskId: string };
  CareHandoff: { taskId: string };
  CareHandoffRespond: { taskId: string };
  CareReassign: { taskId: string };
  CareBoard: undefined;
  CareTimeline: { taskId?: string } | undefined;
  CareReminders: undefined;
  /** Phân tích và báo cáo (Flow 12). */
  ReportAnalysis: undefined;
  ReportPreview: { days: number };
  ReportPrepare: { days?: number } | undefined;
  ReportList: undefined;
  ReportDetail: { reportId: string };
  ReportShare: { reportId: string };
  /** Chọn bác sĩ và đặt lịch (Flow 14). */
  DoctorSearch: undefined;
  DoctorProfile: { doctorId: string };
  BookingSlot: { doctorId: string };
  BookingReview: { holdId: string };
  BookingPayment: { holdId: string };
  BookingResult: { bookingId: string; paymentRef?: string };
  BookingList: undefined;
  BookingDetail: { bookingId: string };
  /** Đổi, hủy lịch và hoàn tiền (Flow 15). */
  BookingManage: { bookingId: string };
  BookingChange: { bookingId: string };
  BookingChangeReview: { bookingId: string; date: string; slot: string; reason: string };
  BookingRefund: { bookingId: string };
  /** Chuẩn bị, tham gia và tài liệu tư vấn (Flow 16). */
  ConsultPrepare: { bookingId: string };
  ConsultDevice: { bookingId: string };
  ConsultCall: { bookingId: string };
  ConsultAfter: { bookingId: string };
  ConsultDocument: { bookingId: string };
  /** Phản ánh, hỗ trợ và kháng nghị (Flow 17). `reference` và `category` điền sẵn biểu mẫu từ nơi gọi. */
  SupportCreate: { reference?: string; category?: 'TECHNICAL' | 'PAYMENT' | 'CLINICAL' | 'PRIVACY' } | undefined;
  SupportCases: undefined;
  SupportCaseDetail: { caseId: string };
  SupportAppeal: { caseId: string };
  Sync: undefined;
  SyncConflict: undefined;
  ReminderDevices: undefined;
  /** Family Plus (Flow 13): Subscription là màn quyền lợi và offer (HM-SCR-35). */
  Subscription: undefined;
  PlusCheckout: undefined;
  PlusManage: undefined;
  PlusRestore: undefined;
  Help: undefined;
  DataAccount: undefined;
  /** Xuất dữ liệu (HM-SCR-22) và xóa tài khoản (HM-SCR-21). */
  ExportData: undefined;
  ExportStatus: undefined;
  DeleteAccount: undefined;
  /** Có scheduleId là sửa lịch thuốc. */
  MedicationForm: { scheduleId?: string };
  MedicationReview: { mode: 'create' | 'edit'; scheduleId?: string; version?: number; draft: MedicationDraft };
  MedicationDetail: { scheduleId: string };
  DoseDetail: { occurrenceId: string };
  /** scheduleId: chỉ xem lịch sử của một lịch; occurrenceId: lần dùng mở từ chi tiết (đích của "Hiệu chỉnh ghi nhận"). */
  DoseHistory: { scheduleId?: string; occurrenceId?: string } | undefined;
  DoseAmend: { occurrenceId: string };
  ProfileSelect: undefined;
  ProfileCreate: undefined;
  HealthRecordType: undefined;
  HealthMeasure: undefined;
  HealthReview: { draft: HealthMeasureDraft };
  HealthCheckin: undefined;
  HealthCheckinReview: undefined;
  HealthDetail: { recordId: string };
  HealthAmend: { recordId: string };
  HealthChart: undefined;
  FamilyInvite: undefined;
  FamilyInviteReview: { draft: InviteDraft };
  FamilyInviteShare: { invitationId: string };
  FamilyInvitationReceived: { invitationId: string };
  FamilyConfirmRecipient: { invitationId: string };
  FamilyGrantDetail: { grantId: string };
  FamilyGrantReduce: { grantId: string };
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
  SessionExpiredPopup: undefined;
};
