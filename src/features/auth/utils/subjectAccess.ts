import type { AuthProfile } from '../types';

/**
 * Quyền của người dùng trên hồ sơ đang xem (prototype Flow 06, authorizeOperation).
 * Hồ sơ của chính mình: toàn quyền. Hồ sơ được chia sẻ: theo grant. Xem và ghi là hai phạm vi riêng:
 * - ghi nhận thuốc hộ cần quyền nhập hộ + ghi nhận thuốc; quản lý lịch cần nhập hộ + lịch thuốc;
 * - nhập số đo hộ cần nhập hộ + sức khỏe; hiệu chỉnh cần thêm quyền hiệu chỉnh.
 */
export type SubjectAccess = {
  isShared: boolean;
  /** Grant còn hiệu lực (hồ sơ của mình luôn true). */
  active: boolean;
  ownerName: string | null;
  grantId: string | null;
  canViewSchedule: boolean;
  canViewMedicine: boolean;
  canViewHealth: boolean;
  canManageSchedule: boolean;
  canConfirmDose: boolean;
  canAmendDose: boolean;
  canWriteHealth: boolean;
  canAmendHealth: boolean;
  /** Có quyền nhập hộ chung (để chọn câu thông báo "chưa được cấp quyền nhập hộ"). */
  canWrite: boolean;
};

export type SubjectAccessKey = Exclude<keyof SubjectAccess, 'isShared' | 'ownerName' | 'grantId'>;

const NONE: SubjectAccess = {
  isShared: false, active: false, ownerName: null, grantId: null,
  canViewSchedule: false, canViewMedicine: false, canViewHealth: false,
  canManageSchedule: false, canConfirmDose: false, canAmendDose: false, canWriteHealth: false, canAmendHealth: false, canWrite: false,
};

export function accessFor(profile: AuthProfile | null | undefined): SubjectAccess {
  if (!profile) return NONE;
  const a = profile.access;
  if (!a) {
    return { ...NONE, active: true, canViewSchedule: true, canViewMedicine: true, canViewHealth: true, canManageSchedule: true, canConfirmDose: true, canAmendDose: true, canWriteHealth: true, canAmendHealth: true, canWrite: true };
  }
  const base = { ...NONE, isShared: true, ownerName: a.ownerName, grantId: a.grantId };
  if (!a.active) return base;
  const s = a.scopes;
  return {
    ...base,
    active: true,
    canViewSchedule: s.schedule,
    canViewMedicine: s.medicine,
    canViewHealth: s.health,
    canManageSchedule: s.write && s.schedule,
    canConfirmDose: s.write && s.medicine,
    canAmendDose: s.write && s.medicine && s.edit,
    canWriteHealth: s.write && s.health,
    canAmendHealth: s.write && s.health && s.edit,
    canWrite: s.write,
  };
}
