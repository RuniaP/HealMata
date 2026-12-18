import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, CheckboxRow, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import type { AppStackParamList } from '../../../../types';
import { useAuthForm } from '../../../auth/hooks';
import { useActiveProfile, useCurrentUser } from '../../../auth';
import { normalizeEmail, validateEmail } from '../../../auth/validations';
import type { ScopeKey } from '../../types';
import { SCOPE_LABELS, SCOPE_ORDER, emptyInviteDraft, normalizeScopes, validateNotSelf, validateRecipientName, validateShareScopes } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyInvite'>;
const FIELDS = ['name', 'email'] as const;

/** Mời người thân (prototype HM-SCR-07): chọn người nhận và phạm vi chia sẻ. */
export function InviteFormScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const ownEmail = useCurrentUser()?.email;
  const [draft, setDraft] = useState(emptyInviteDraft);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);

  const toggle = (key: ScopeKey, value: boolean) => {
    setDraft((d) => ({ ...d, scopes: { ...d.scopes, [key]: value } }));
    setScopeError(null);
  };

  const onSubmit = () => {
    const scopes = normalizeScopes(draft.scopes);
    const valid = form.applyErrors({ name: validateRecipientName(draft.recipientName), email: validateEmail(draft.recipientEmail) ?? validateNotSelf(draft.recipientEmail, ownEmail) });
    const scopeErr = validateShareScopes(scopes);
    setScopeError(scopeErr);
    if (!valid || scopeErr) return;
    navigation.navigate('FamilyInviteReview', {
      draft: { recipientName: draft.recipientName.trim(), recipientEmail: normalizeEmail(draft.recipientEmail), scopes },
    });
  };

  return (
    <ScreenContainer tab="Family" title="Mời người thân" onBack={() => navigation.goBack()}>
      <Card>
        <AuthInput label="Người nhận" value={draft.recipientName} {...form.field('name', (v) => setDraft((d) => ({ ...d, recipientName: v })))} />
        <AuthInput
          label="Email người nhận"
          value={draft.recipientEmail}
          {...form.field('email', (v) => setDraft((d) => ({ ...d, recipientEmail: v })))}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {SCOPE_ORDER.map((k, i) => (
          <CheckboxRow key={k} label={SCOPE_LABELS[k]} checked={draft.scopes[k]} onChange={(v) => toggle(k, v)} error={i === SCOPE_ORDER.length - 1 ? scopeError : null} />
        ))}
        <PrimaryButton title="Xem lại lời mời" onPress={onSubmit} />
      </Card>
      <NoteText>{tr('Quyền chỉ theo chiều')} {profile?.displayName ?? tr('bạn')} {tr('→ người nhận, không tự chia sẻ ngược.')}</NoteText>
    </ScreenContainer>
  );
}
