import { useTranslation } from '../../../../i18n/language';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { Card, HelpHeaderButton, OptionList, PrimaryButton, ProgressBar, ScreenContainer, StatusPill } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { CheckinPendingCard, CheckinQueuedCard, CheckinSavedCard } from '../../components';
import { useCheckinSave, useCheckinSession } from '../../hooks';
import type { CheckinAnswers } from '../../types';
import { staticQuestionSource } from '../../utils';
import { GROUP_BACKEND } from '../../../auth/utils/demoConfig';
import { GroupHealthCheckinScreen } from '../checkinGroup/GroupCheckinScreens';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthCheckin'>;

/** AI hỏi thăm sức khỏe (prototype ai-health.js): từng câu một, có nhánh, bỏ qua và quay lại được. */
function LocalHealthCheckinScreen({ navigation }: Props) {
  const tr = useTranslation();
  const session = useCheckinSession();
  const { save, saving, error: saveError } = useCheckinSave();
  const [error, setError] = useState<string | null>(null);
  const draft = session.draft;

  useEffect(() => {
    if (!draft) session.start(); // vào thẳng màn này mà chưa có nháp
  }, [draft, session]);

  if (!draft) return null;
  const toHistory = () => navigation.navigate('MainTabs', { screen: 'Health' });
  const shell = (children: React.ReactNode) => (
    <ScreenContainer tab="Health" title="AI hỏi thăm sức khỏe" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      {children}
    </ScreenContainer>
  );

  if (draft.status === 'saved') return shell(<CheckinSavedCard onNew={() => session.restart()} onHistory={toHistory} />);
  if (draft.status === 'queued') return shell(<CheckinQueuedCard onSync={() => navigation.navigate('Sync')} onNew={() => session.restart()} />);
  if (draft.status === 'pending')
    return shell(<CheckinPendingCard onCheck={() => void save()} onNew={() => session.restart()} checking={saving} error={saveError} />);

  const questions = staticQuestionSource.getQuestions(draft.answers);
  const index = Math.min(draft.index, questions.length - 1);
  const question = questions[index];
  const current = draft.answers[question.id];
  const answered = current !== undefined && current !== null;
  const isLast = index + 1 >= questions.length;

  const withAnswer = (value: string | number | null): CheckinAnswers => {
    const next = { ...draft.answers, [question.id]: value };
    if (question.id === 'symptom' && (value === null || value === 'none')) delete next.severity; // bỏ nhánh mức khó chịu
    return next;
  };

  const goNext = (answers: CheckinAnswers) => {
    setError(null);
    if (index + 1 >= staticQuestionSource.getQuestions(answers).length) {
      session.patch({ answers });
      navigation.navigate('HealthCheckinReview');
    } else session.patch({ answers, index: index + 1 });
  };

  const onNext = () => {
    if (current === undefined) return setError('Hãy chọn một câu trả lời hoặc bấm Bỏ qua.');
    goNext(draft.answers);
  };

  const previous = () => session.patch({ index: Math.max(0, index - 1) });

  return (
    <ScreenContainer
      tab="Health"
      title="AI hỏi thăm sức khỏe"
      onBack={() => (index > 0 ? previous() : navigation.goBack())}
      headerRight={<HelpHeaderButton />}
    >

      <View style={styles.intro}>
        <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
        <View style={styles.introText}>
          <StatusPill label={`Câu ${index + 1} / ${questions.length}`} tone="success" />
          <Text style={styles.note}>{tr('Câu hỏi mẫu có nhánh theo câu trả lời. Bạn có thể bỏ qua từng câu.')}</Text>
        </View>
      </View>

      <View style={styles.progress}>
        <ProgressBar value={(index + 1) / questions.length} label={`Câu ${index + 1} trên ${questions.length}`} />
      </View>

      <Card>
        <Text style={styles.title}>{tr(question.title)}</Text>
        <OptionList
          options={question.options.map((o) => ({ value: String(o.code), label: o.label }))}
          value={answered ? String(current) : undefined}
          onChange={(code) => {
            const option = question.options.find((o) => String(o.code) === code);
            session.patch({ answers: withAnswer(option ? option.code : code) });
            setError(null);
          }}
          error={error}
        />
        <PrimaryButton title={isLast ? 'Xem lại câu trả lời' : 'Câu tiếp theo'} onPress={onNext} />
        <PrimaryButton title="Bỏ qua câu này" variant="ghost" onPress={() => goNext(withAnswer(null))} />
        {index > 0 ? <PrimaryButton title="Câu trước" variant="secondary" onPress={previous} /> : null}
      </Card>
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

/** Back-end nhóm: câu hỏi động từ server; còn lại dùng bộ câu mẫu trong app. */
export const HealthCheckinScreen = GROUP_BACKEND ? GroupHealthCheckinScreen : LocalHealthCheckinScreen;
