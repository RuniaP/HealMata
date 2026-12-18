import { useIsFocused } from '@react-navigation/native';
import { useLanguage, useTranslation } from '../../../../i18n/language';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { AuthInput, Card, NoteText, OptionList, PrimaryButton, ProgressBar, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { todayDateString, zonedDateTimeToIso } from '../../../../utils/dateTime';
import { useActiveProfile, useCurrentUser } from '../../../auth';
import { AuthErrorState } from '../../../auth/components';
import { validateTime } from '../../../medication/utils/medicationValidators';
import { groupCheckinApi } from '../../api/groupCheckinApi';
import { useGroupCheckinStore } from '../../stores/groupCheckinStore';
import { toHealthErrorMessage } from '../../utils';

const nowTime = () => new Date().toTimeString().slice(0, 5);

/** Phiên hỏi đáp của hồ sơ đang xem; tự tạo phiên mới khi chưa có hoặc phiên cũ đã đóng. */
function useGroupSession() {
  const language = useLanguage((s) => s.language);
  const focused = useIsFocused();
  const user = useCurrentUser();
  const profile = useActiveProfile();
  const key = user && profile ? `${user.accountId}|${profile.profileId}` : null;
  const entry = useGroupCheckinStore((s) => (key ? s.entries[key] ?? null : null));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const profileId = profile?.profileId;
  const load = useCallback(async () => {
    if (!key || !profileId) return;
    const current = useGroupCheckinStore.getState().entries[key];
    setBusy(true);
    setError(null);
    try {
      const session = current?.session.status === 'DRAFT'
        ? await groupCheckinApi.get(profileId, current.session.session_id, language)
        : await groupCheckinApi.create(profileId, language);
      useGroupCheckinStore.getState().set(key, session, language);
    } catch (e) {
      setError(toHealthErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  }, [key, profileId, language]);

  const needsLoad = !entry || entry.session.status !== 'DRAFT' || entry.locale !== language;
  useEffect(() => { setError(null); }, [language]);
  useEffect(() => {
    if (focused && key && needsLoad && !busy && !error) void load();
  }, [focused, key, needsLoad, busy, error, load]);

  return { key, profile, entry, error, busy, setError, setBusy, load, focused, language, needsLoad };
}

type CheckinProps = NativeStackScreenProps<AppStackParamList, 'HealthCheckin'>;

/** AI hỏi thăm: câu hỏi do back-end chọn, app chỉ hiển thị `next_question` đến khi sẵn sàng xem lại. */
export function GroupHealthCheckinScreen({ navigation }: CheckinProps) {
  const tr = useTranslation();
  const { key, profile, entry, error, busy, setError, setBusy, load, focused, language, needsLoad } = useGroupSession();
  const [viewId, setViewId] = useState<string | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const session = entry?.session;
  const question = session ? (viewId ? entry?.questions[viewId] ?? session.next_question : session.next_question) : null;

  useEffect(() => {
    if (focused && !needsLoad && !busy && session && !question && !session.next_question) navigation.navigate('HealthCheckinReview');
  }, [focused, needsLoad, busy, session, question, navigation]);

  const savedChoice = session?.answers.find((a) => a.question_id === question?.question_id)?.answer_code ?? null;
  useEffect(() => { setChoice(savedChoice); }, [question?.question_id, session?.session_id, savedChoice]);

  const send = async (skipped: boolean) => {
    if (!key || !profile || !session || !question || busy || needsLoad) return;
    if (!skipped && !choice) return setError('Hãy chọn một câu trả lời hoặc bấm Bỏ qua.');
    setBusy(true);
    setError(null);
    try {
      const next = await groupCheckinApi.answer(profile.profileId, session.session_id, {
        question_id: question.question_id, skipped, ...(skipped ? {} : { answer_code: choice as string }), expected_version: session.version,
      }, language);
      useGroupCheckinStore.getState().set(key, next, language);
      setViewId(null);

    } catch (e) {
      setError(toHealthErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  const answered = session?.answers.map((a) => a.question_id) ?? [];
  const position = question ? (answered.includes(question.question_id) ? answered.indexOf(question.question_id) : answered.length) : 0;
  const previousId = position > 0 ? answered[position - 1] : null;
  const total = Math.max(session?.total_active_questions ?? 1, position + 1);

  return (
    <ScreenContainer tab="Health" title="AI hỏi thăm sức khỏe" onBack={() => (previousId ? setViewId(previousId) : navigation.goBack())}>
      {needsLoad || !session || !question ? (
        <Card>
          {error ? <AuthErrorState message={error} /> : <ActivityIndicator color={colors.primary} />}
          {error ? <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void load()} /> : null}
        </Card>
      ) : (
        <>
          <View style={styles.intro}>
            <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
            <View style={styles.introText}>
              <StatusPill label={`Câu ${position + 1} / ${total}`} tone="success" />
              <Text style={styles.note}>{tr('Câu hỏi do hệ thống chọn theo câu trả lời của bạn. Bạn có thể bỏ qua từng câu.')}</Text>
            </View>
          </View>
          <View style={styles.progress}>
            <ProgressBar value={(position + 1) / total} label={`Câu ${position + 1} trên ${total}`} />
          </View>
          <Card>
            {entry?.questionLocales[question.question_id] !== language ? (
              <NoteText>{tr('Câu hỏi trước có thể vẫn dùng ngôn ngữ ban đầu.')}</NoteText>
            ) : null}
            <Text style={styles.title}>{entry?.questionLocales[question.question_id] === language ? question.prompt : tr(session.answers.find((a) => a.question_id === question.question_id)?.prompt ?? question.prompt)}</Text>
            <OptionList options={question.options.map((o) => ({ value: o.code, label: o.label }))} value={choice ?? undefined} disabled={busy} onChange={(c) => { setChoice(c); setError(null); }} error={error} />
            <PrimaryButton title="Câu tiếp theo" onPress={() => void send(false)} loading={busy} />
            <PrimaryButton title="Bỏ qua câu này" variant="ghost" disabled={busy} onPress={() => void send(true)} />
            {previousId ? <PrimaryButton title="Câu trước" variant="secondary" disabled={busy} onPress={() => setViewId(previousId)} /> : null}
          </Card>
        </>
      )}
    </ScreenContainer>
  );
}

type ReviewProps = NativeStackScreenProps<AppStackParamList, 'HealthCheckinReview'>;

/** Xem lại câu trả lời rồi gửi phiên lên back-end tạo bản ghi sức khỏe. */
export function GroupHealthCheckinReviewScreen({ navigation }: ReviewProps) {
  const tr = useTranslation();
  const { key, profile, entry, error, busy, setError, setBusy, language, needsLoad, load } = useGroupSession();
  const [time, setTime] = useState(nowTime());
  const [timeError, setTimeError] = useState<string | null>(null);
  const session = entry?.session;

  const submit = async () => {
    if (!key || !profile || !session || busy || needsLoad) return;
    const invalid = validateTime(time);
    if (invalid) return setTimeError(invalid);
    setBusy(true);
    setError(null);
    try {
      await groupCheckinApi.submit(profile.profileId, session.session_id, {
        expected_version: session.version, reported_at: zonedDateTimeToIso(todayDateString(), time.trim(), profile.timezone),
      }, language);
      useGroupCheckinStore.getState().clear(key);
      navigation.navigate('MainTabs', { screen: 'Health' });
    } catch (e) {
      setError(toHealthErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Health" title="Xem lại câu trả lời" onBack={() => navigation.goBack()}>
      {needsLoad || !session ? (
        <Card>
          {error ? <AuthErrorState message={error} /> : <ActivityIndicator color={colors.primary} />}
          {error ? <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void load()} /> : null}
        </Card>
      ) : (
        <Card>
          <NoteText>{tr('Chỉ lưu sau khi bạn xác nhận. Đáp án được giữ theo mã, không phụ thuộc ngôn ngữ.')}</NoteText>
          <SummaryList rows={session.answers.map((a): [string, string] => [a.prompt, a.skipped ? 'Đã bỏ qua' : a.answer_label || a.answer_code || '—'])} />
          <AuthInput label="Thời điểm ghi nhận (HH:mm)" value={time} onChangeText={(v) => { setTime(v); setTimeError(null); }} error={timeError} keyboardType="numbers-and-punctuation" maxLength={5} editable={!busy} />
          <AuthErrorState message={error} />
          <PrimaryButton title="Xác nhận lưu câu trả lời" onPress={() => void submit()} loading={busy} />
          <PrimaryButton title="Chỉnh lại câu trả lời" variant="secondary" disabled={busy} onPress={() => navigation.goBack()} />
        </Card>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd, marginBottom: spacing.smMd },
  mascot: { width: 64, height: 68 },
  introText: { flex: 1, gap: spacing.xs },
  note: { ...typography.label, color: colors.textSecondary },
  progress: { marginBottom: spacing.md },
  title: { ...typography.heading, fontSize: 20, lineHeight: 27, color: colors.textPrimary, marginBottom: spacing.md },
});
