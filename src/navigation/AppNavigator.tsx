import { Platform } from 'react-native';
import { colors } from '../theme';
import React from 'react';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import type { AppStackParamList } from '../types';
import { FirstSetupScreen, useAuthStore } from '../features/auth';
import { DataAccountScreen, DeleteAccountScreen, ExportDataScreen, ExportStatusScreen, HelpScreen } from '../features/account';
import {
  DoseAmendScreen,
  DoseDetailScreen,
  DoseHistoryScreen,
  MedicationDetailScreen,
  MedicationFormScreen,
  MedicationReviewScreen,
} from '../features/medication';
import {
  ConfirmRecipientScreen,
  GrantDetailScreen,
  GrantReduceScreen,
  InvitationReceivedScreen,
  InviteFormScreen,
  InviteReviewScreen,
  InviteShareScreen,
} from '../features/family';
import {
  HealthAmendScreen,
  HealthChartScreen,
  HealthCheckinReviewScreen,
  HealthCheckinScreen,
  HealthDetailScreen,
  HealthMeasureScreen,
  HealthRecordTypeScreen,
  HealthReviewScreen,
} from '../features/health';
import { ProfileCreateScreen, ProfileSelectScreen } from '../features/profile';
import {
  BookingChangeReviewScreen,
  BookingChangeScreen,
  BookingDetailScreen,
  BookingListScreen,
  BookingManageScreen,
  BookingPaymentScreen,
  BookingRefundScreen,
  BookingResultScreen,
  BookingReviewScreen,
  BookingSlotScreen,
  DoctorProfileScreen,
  DoctorSearchScreen,
} from '../features/booking';
import { ConsultAfterScreen, ConsultCallScreen, ConsultDeviceScreen, ConsultDocumentScreen, ConsultPrepareScreen } from '../features/consult';
import { SupportAppealScreen, SupportCaseDetailScreen, SupportCasesScreen, SupportCreateScreen } from '../features/support';
import { PlusCheckoutScreen, PlusManageScreen, PlusOfferScreen, PlusRestoreScreen } from '../features/plus';
import {
  ReportAnalysisScreen,
  ReportDetailScreen,
  ReportListScreen,
  ReportPrepareScreen,
  ReportPreviewScreen,
  ReportShareScreen,
} from '../features/reports';
import {
  CareBoardScreen,
  CareHandoffRespondScreen,
  CareHandoffScreen,
  CareReassignScreen,
  CareRemindersScreen,
  CareTimelineScreen,
  CareWorkCreateScreen,
  CareWorkDetailScreen,
  CareWorkInviteScreen,
  CareWorkListScreen,
} from '../features/care';
import { SyncConflictScreen, SyncScreen, useSyncBootstrap } from '../features/sync';
import { ReminderDevicesScreen, ReminderPlanScreen, RemindersScreen, useReminderBootstrap } from '../features/reminders';
import { withAccess } from '../features/family/components/withAccess';
import { MainTabNavigator } from './MainTabNavigator';

const Stack = createStackNavigator<AppStackParamList>();

const GuardedReportAnalysisScreen = withAccess(ReportAnalysisScreen, 'canViewHealth', 'Phân tích & báo cáo');
const GuardedReportPreviewScreen = withAccess(ReportPreviewScreen, 'canViewHealth', 'Xem trước báo cáo');
const GuardedReportPrepareScreen = withAccess(ReportPrepareScreen, 'canViewHealth', 'Tạo báo cáo');
const GuardedReportListScreen = withAccess(ReportListScreen, 'canViewHealth', 'Báo cáo đã lưu');
const GuardedReportDetailScreen = withAccess(ReportDetailScreen, 'canViewHealth', 'Báo cáo');
const GuardedReportShareScreen = withAccess(ReportShareScreen, 'canViewHealth', 'Chia sẻ báo cáo');
// Hồ sơ được chia sẻ: màn chỉ mở khi grant đủ quyền (xem và ghi là hai phạm vi riêng).
const GuardedMedicationFormScreen = withAccess(MedicationFormScreen, 'canManageSchedule', 'Lịch thuốc');
const GuardedMedicationReviewScreen = withAccess(MedicationReviewScreen, 'canManageSchedule', 'Lịch thuốc');
const GuardedMedicationDetailScreen = withAccess(MedicationDetailScreen, 'canViewSchedule', 'Chi tiết lịch');
const GuardedDoseDetailScreen = withAccess(DoseDetailScreen, 'canViewMedicine', 'Lần dùng thuốc');
const GuardedDoseHistoryScreen = withAccess(DoseHistoryScreen, 'canViewMedicine', 'Lịch sử dùng thuốc');
const GuardedDoseAmendScreen = withAccess(DoseAmendScreen, 'canAmendDose', 'Hiệu chỉnh lần dùng');
const GuardedHealthRecordTypeScreen = withAccess(HealthRecordTypeScreen, 'canWriteHealth', 'Ghi nhận sức khỏe');
const GuardedHealthMeasureScreen = withAccess(HealthMeasureScreen, 'canWriteHealth', 'Nhập số đo');
const GuardedHealthReviewScreen = withAccess(HealthReviewScreen, 'canWriteHealth', 'Xem lại số đo');
const GuardedHealthCheckinScreen = withAccess(HealthCheckinScreen, 'canWriteHealth', 'Hỏi đáp sức khỏe');
const GuardedHealthCheckinReviewScreen = withAccess(HealthCheckinReviewScreen, 'canWriteHealth', 'Xem lại hỏi đáp');
const GuardedHealthDetailScreen = withAccess(HealthDetailScreen, 'canViewHealth', 'Chi tiết ghi nhận');
const GuardedHealthAmendScreen = withAccess(HealthAmendScreen, 'canAmendHealth', 'Hiệu chỉnh số đo');
const GuardedHealthChartScreen = withAccess(HealthChartScreen, 'canViewHealth', 'Biểu đồ cơ bản');



export function AppNavigator() {
  useReminderBootstrap();
  useSyncBootstrap();
  const firstSetupCompleted = useAuthStore((s) => s.currentUser?.firstSetupCompleted ?? false);
  return (
    <Stack.Navigator
      initialRouteName={firstSetupCompleted ? 'MainTabs' : 'FirstSetup'}
      screenOptions={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
        gestureEnabled: Platform.OS === 'ios',
        cardStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="FirstSetup" component={FirstSetupScreen} />
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Notification" component={RemindersScreen} />
      <Stack.Screen name="CareWorkList" component={CareWorkListScreen} />
      <Stack.Screen name="CareWorkCreate" component={CareWorkCreateScreen} />
      <Stack.Screen name="CareWorkInvite" component={CareWorkInviteScreen} />
      <Stack.Screen name="CareWorkDetail" component={CareWorkDetailScreen} />
      <Stack.Screen name="CareHandoff" component={CareHandoffScreen} />
      <Stack.Screen name="CareHandoffRespond" component={CareHandoffRespondScreen} />
      <Stack.Screen name="CareReassign" component={CareReassignScreen} />
      <Stack.Screen name="CareBoard" component={CareBoardScreen} />
      <Stack.Screen name="CareTimeline" component={CareTimelineScreen} />
      <Stack.Screen name="CareReminders" component={CareRemindersScreen} />
      <Stack.Screen name="ReportAnalysis" component={GuardedReportAnalysisScreen} />
      <Stack.Screen name="ReportPreview" component={GuardedReportPreviewScreen} />
      <Stack.Screen name="ReportPrepare" component={GuardedReportPrepareScreen} />
      <Stack.Screen name="ReportList" component={GuardedReportListScreen} />
      <Stack.Screen name="ReportDetail" component={GuardedReportDetailScreen} />
      <Stack.Screen name="ReportShare" component={GuardedReportShareScreen} />
      <Stack.Screen name="DoctorSearch" component={DoctorSearchScreen} />
      <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
      <Stack.Screen name="BookingSlot" component={BookingSlotScreen} />
      <Stack.Screen name="BookingReview" component={BookingReviewScreen} />
      <Stack.Screen name="BookingPayment" component={BookingPaymentScreen} />
      <Stack.Screen name="BookingResult" component={BookingResultScreen} />
      <Stack.Screen name="BookingList" component={BookingListScreen} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} />
      <Stack.Screen name="BookingManage" component={BookingManageScreen} />
      <Stack.Screen name="BookingChange" component={BookingChangeScreen} />
      <Stack.Screen name="BookingChangeReview" component={BookingChangeReviewScreen} />
      <Stack.Screen name="BookingRefund" component={BookingRefundScreen} />
      <Stack.Screen name="ConsultPrepare" component={ConsultPrepareScreen} />
      <Stack.Screen name="ConsultDevice" component={ConsultDeviceScreen} />
      <Stack.Screen name="ConsultCall" component={ConsultCallScreen} />
      <Stack.Screen name="ConsultAfter" component={ConsultAfterScreen} />
      <Stack.Screen name="ConsultDocument" component={ConsultDocumentScreen} />
      <Stack.Screen name="SupportCreate" component={SupportCreateScreen} />
      <Stack.Screen name="SupportCases" component={SupportCasesScreen} />
      <Stack.Screen name="SupportCaseDetail" component={SupportCaseDetailScreen} />
      <Stack.Screen name="SupportAppeal" component={SupportAppealScreen} />
      <Stack.Screen name="Sync" component={SyncScreen} />
      <Stack.Screen name="SyncConflict" component={SyncConflictScreen} />
      <Stack.Screen name="ReminderPlan" component={ReminderPlanScreen} />
      <Stack.Screen name="ReminderDevices" component={ReminderDevicesScreen} />
      <Stack.Screen name="Subscription" component={PlusOfferScreen} />
      <Stack.Screen name="PlusCheckout" component={PlusCheckoutScreen} />
      <Stack.Screen name="PlusManage" component={PlusManageScreen} />
      <Stack.Screen name="PlusRestore" component={PlusRestoreScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="DataAccount" component={DataAccountScreen} />
      <Stack.Screen name="ExportData" component={ExportDataScreen} />
      <Stack.Screen name="ExportStatus" component={ExportStatusScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="MedicationForm" component={GuardedMedicationFormScreen} />
      <Stack.Screen name="MedicationReview" component={GuardedMedicationReviewScreen} />
      <Stack.Screen name="MedicationDetail" component={GuardedMedicationDetailScreen} />
      <Stack.Screen name="DoseDetail" component={GuardedDoseDetailScreen} />
      <Stack.Screen name="DoseHistory" component={GuardedDoseHistoryScreen} />
      <Stack.Screen name="DoseAmend" component={GuardedDoseAmendScreen} />
      <Stack.Screen name="ProfileSelect" component={ProfileSelectScreen} />
      <Stack.Screen name="ProfileCreate" component={ProfileCreateScreen} />
      <Stack.Screen name="HealthRecordType" component={GuardedHealthRecordTypeScreen} />
      <Stack.Screen name="HealthMeasure" component={GuardedHealthMeasureScreen} />
      <Stack.Screen name="HealthReview" component={GuardedHealthReviewScreen} />
      <Stack.Screen name="HealthCheckin" component={GuardedHealthCheckinScreen} />
      <Stack.Screen name="HealthCheckinReview" component={GuardedHealthCheckinReviewScreen} />
      <Stack.Screen name="HealthDetail" component={GuardedHealthDetailScreen} />
      <Stack.Screen name="HealthAmend" component={GuardedHealthAmendScreen} />
      <Stack.Screen name="HealthChart" component={GuardedHealthChartScreen} />
      <Stack.Screen name="FamilyInvite" component={InviteFormScreen} />
      <Stack.Screen name="FamilyInviteReview" component={InviteReviewScreen} />
      <Stack.Screen name="FamilyInviteShare" component={InviteShareScreen} />
      <Stack.Screen name="FamilyInvitationReceived" component={InvitationReceivedScreen} />
      <Stack.Screen name="FamilyConfirmRecipient" component={ConfirmRecipientScreen} />
      <Stack.Screen name="FamilyGrantDetail" component={GrantDetailScreen} />
      <Stack.Screen name="FamilyGrantReduce" component={GrantReduceScreen} />
    </Stack.Navigator>
  );
}
