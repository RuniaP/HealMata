import { ApiError, apiClient } from '../../../services/apiClient';
import { tokenStorageService } from '../services/tokenStorageService';
import type { AcceptedResponse, ProfileDto, ProfileListResponse, SessionResponse } from '../types';
import { normalizeEmail } from '../validations/authValidators';
import { authApi, type AuthApi } from './authApi';

// Adapter for HealMata_BE_group (Go/Gin). Never send Node registration_id to Go.
type RegistrationResult = { email: string; verification_required: boolean };
type VerificationResult = { email: string; verified: boolean };
type DeliveryResult = { resend_available_in_seconds?: number };
type CurrentSession = {
  authenticated: boolean;
  email_verified: boolean;
  next_step: 'VERIFY_EMAIL' | 'COMPLETE_PROFILE' | 'READY';
  user: { id: string; email: string | null; account_status: string; first_setup_completed: boolean };
};

const withSession = async () => ({
  requiresAuth: true as const,
  accessToken: await tokenStorageService.getAccessToken(),
});
const pending = (email: string, verified = false): SessionResponse => ({
  // This is only a UI transition, not a real account or session. Never stored.
  account: { account_id: '', email, display_name: null, status: 'ACTIVE', email_verified: verified },
  session: null,
  next_step: verified ? 'EMAIL_VERIFIED' : 'VERIFY_EMAIL',
});
const accepted = (d: DeliveryResult): AcceptedResponse => ({ accepted: true, resend_after: d.resend_available_in_seconds ?? 60 });
const unsupported = async (): Promise<never> => { throw new ApiError('FEATURE_NOT_AVAILABLE', 501); };

export const groupAuthApi: AuthApi = {
  ...authApi,
  async login(body) {
    try {
      return await authApi.login(body);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'EMAIL_VERIFICATION_REQUIRED') {
        return pending(normalizeEmail(body.email));
      }
      throw e;
    }
  },
  async register(body) {
    if (!body.accepted_terms) throw new ApiError('AUTH_VALIDATION_ERROR', 400);
    const d = await apiClient.post<RegistrationResult>('/auth/registrations', {
      email: normalizeEmail(body.email), password: body.password, full_name: body.display_name.trim(),
    });
    if (d.verification_required !== true) throw new ApiError('UNEXPECTED_RESPONSE');
    return pending(d.email);
  },
  async sendEmailVerification(body) {
    return accepted(await apiClient.post<DeliveryResult>('/auth/email-verifications', { email: normalizeEmail(body.email) }));
  },
  async confirmEmailVerification(body) {
    const d = await apiClient.post<VerificationResult>('/auth/email-verifications/confirm', {
      email: normalizeEmail(body.email), code: body.code.trim(),
    });
    if (d.verified !== true) throw new ApiError('UNEXPECTED_RESPONSE');
    return pending(d.email, true);
  },
  async requestRecovery(body) {
    return accepted(await apiClient.post<DeliveryResult>('/auth/recovery', { email: normalizeEmail(body.email) }));
  },
  async confirmRecovery(body) {
    await apiClient.post<{ email: string; sessions_revoked: boolean }>('/auth/recoveries/confirm', {
      email: normalizeEmail(body.email), code: body.code.trim(), new_password: body.new_password,
    });
  },
  async getSession() {
    const d = await apiClient.get<CurrentSession>('/auth/session', await withSession());
    if (!d.authenticated || !d.user?.id || d.user.account_status !== 'active') throw new ApiError('AUTH_UNAUTHORIZED', 401);
    if (!d.email_verified || d.next_step === 'VERIFY_EMAIL') throw new ApiError('EMAIL_VERIFICATION_REQUIRED', 403);
    if (d.next_step !== 'READY' && d.next_step !== 'COMPLETE_PROFILE') throw new ApiError('UNEXPECTED_RESPONSE');
    return {
      account: { account_id: d.user.id, email: d.user.email, display_name: null, status: 'ACTIVE', email_verified: true },
      session: null,
      next_step: d.next_step === 'COMPLETE_PROFILE' ? 'SETUP_PROFILE' : null,
    };
  },
  async listProfiles() {
    // No synthetic profile IDs or seed fallback against the real group DB.
    const d = await apiClient.get<ProfileListResponse>('/profiles', await withSession());
    if (!Array.isArray(d.items)) throw new ApiError('UNEXPECTED_RESPONSE');
    return d;
  },
  async createProfile(body) {
    return apiClient.post<ProfileDto>('/profiles', body, await withSession());
  },
  // Existing UI only has a placeholder provider token. Enable once real OAuth SDK is integrated.
  exchangeProvider: unsupported,
  linkIdentity: unsupported,
};
