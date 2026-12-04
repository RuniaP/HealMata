import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, CheckboxRow, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { familyService } from '../../services';
import type { AccessGrantDto, AccessScopes, ScopeKey } from '../../types';
import { SCOPE_LABELS, SCOPE_ORDER, normalizeScopes, toFamilyErrorMessage, validateReduce } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyGrantReduce'>;

/** Giảm quyền chia sẻ (prototype HM-SCR-17 reduce): chỉ bỏ quyền đang có, muốn thêm quyền cần lời mời mới. */
export function GrantReduceScreen({ navigation, route }: Props) {
  const { grantId } = route.params;
  const [grant, setGrant] = useState<AccessGrantDto | null>(null);
  const [scopes, setScopes] = useState<AccessScopes | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const keyRef = useRef<{ sig: string; key: string }>({ sig: '', key: '' });

  useEffect(() => {
    let cancelled = false;
    familyService.api
      .getGrant(grantId)
      .then((g) => {
        if (cancelled) return;
        setGrant(g);
        setScopes(g.scopes);
      })
      .catch((e) => !cancelled && setLoadError(toFamilyErrorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [grantId]);

  const onReview = () => {
    if (!grant || !scopes) return;
    const next = normalizeScopes(scopes);
    const err = validateReduce(grant.scopes, next);
    setFormError(err);
    if (!err) setConfirm(true);
  };

  const onApply = async () => {
    if (!grant || !scopes || busy) return;
    const next = normalizeScopes(scopes);
    const body = { expected_version: grant.version, scopes: next };
    const sig = JSON.stringify(body);
    if (keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    try {
      await familyService.api.reduceGrant(grant.grant_id, body, keyRef.current.key);
      setConfirm(false);
      navigation.goBack(); // về chi tiết quyền (tự tải lại khi focus)
    } catch (e) {
      setConfirm(false);
      setActionError(toFamilyErrorMessage(e, true));
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Family" title="Giảm quyền chia sẻ" onBack={() => navigation.goBack()}>
      {!grant && !loadError ? <ActivityIndicator color={colors.primary} /> : null}
      <AuthErrorState message={loadError} />
      {grant && scopes ? (
        <Card>
          <Text accessibilityRole="header" style={{ marginBottom: 8, color: colors.textPrimary }}>
            Giữ lại quyền nào?
          </Text>
          {SCOPE_ORDER.filter((k) => grant.scopes[k]).map((k: ScopeKey) => (
            <CheckboxRow
              key={k}
              label={SCOPE_LABELS[k]}
              checked={scopes[k]}
              onChange={(v) => {
                setScopes({ ...scopes, [k]: v });
                setFormError(null);
              }}
            />
          ))}
          <NoteText>Chỉ bỏ quyền đang có. Muốn thêm quyền cần lời mời hoặc đồng ý mới.</NoteText>
          <AuthErrorState message={formError ?? actionError} />
          <PrimaryButton title="Xem lại tác động" onPress={onReview} />
        </Card>
      ) : null}

      <ConfirmDialog
        visible={confirm}
        title="Xác nhận giảm quyền?"
        message={`${grant?.counterpart_name ?? 'Người nhận'} sẽ mất các quyền được bỏ chọn; quyền còn lại tiếp tục có hiệu lực.\n\nChiều: ${grant?.profile_name ?? ''} → ${grant?.counterpart_name ?? ''}\nDữ liệu gốc: Được giữ nguyên\nThiết bị offline: Cập nhật khi kết nối lại`}
        onRequestClose={() => setConfirm(false)}
        actions={[
          { title: 'Áp dụng giảm quyền', variant: 'primary', loading: busy, onPress: onApply },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setConfirm(false) },
        ]}
      />
    </ScreenContainer>
  );
}
