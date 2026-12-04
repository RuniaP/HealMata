// Flow 05–07 (Gia đình và Quyền) thuộc Đợt 2 của Backend Handoff, CHƯA có hợp đồng API. Toàn bộ DTO là GIẢ ĐỊNH theo mô hình khái niệm
// của handoff: Invitation, Connection, AccessGrant, AccessGrantRevision, Revocation, AuditEvent. Quyền A → B độc lập với B → A.
export type ScopeKey = 'schedule' | 'medicine' | 'health' | 'write' | 'edit';
export type AccessScopes = Record<ScopeKey, boolean>;
export type Direction = 'OUTGOING' | 'INCOMING';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'REJECTED' | 'COMPLETED';

export type InvitationDto = {
  invitation_id: string;
  profile_id: string;
  profile_name: string; // hồ sơ được chia sẻ
  direction: Direction;
  counterpart_name: string;
  counterpart_email_masked: string;
  scopes: AccessScopes;
  status: InvitationStatus;
  code: string | null; // mã lời mời (chỉ phía người gửi)
  version: number;
  created_at: string;
};

export type GrantStatus = 'ACTIVE' | 'REVOKED';

export type AccessGrantDto = {
  grant_id: string;
  profile_id: string;
  profile_name: string;
  direction: Direction;
  counterpart_name: string;
  relation: string | null;
  scopes: AccessScopes;
  status: GrantStatus;
  version: number;
  activated_at: string;
};

export type InvitationListResponse = { items: InvitationDto[] };
export type GrantListResponse = { items: AccessGrantDto[] };

export type CreateInvitationRequest = { recipient_name: string; recipient_email: string; scopes: AccessScopes };
export type ReduceGrantRequest = { expected_version: number; scopes: AccessScopes };
export type VersionedRequest = { expected_version: number };

// ---- Mô hình cho UI ----
export type InviteDraft = { recipientName: string; recipientEmail: string; scopes: AccessScopes };

/** Tổng quan cho tab Gia đình của một hồ sơ. */
export type FamilyOverview = {
  outgoingGrants: AccessGrantDto[];
  incomingGrants: AccessGrantDto[];
  outgoingInvitations: InvitationDto[];
  incomingInvitations: InvitationDto[];
};
