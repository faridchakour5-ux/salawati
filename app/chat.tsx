import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { PRIMARY_STORE } from '@/data/seed';
import { ChatMessage } from '@/domain/models';
import { useNotificationStore } from '@/store/notificationStore';
import { useSyncStore } from '@/store/syncStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatTime } from '@/utils/format';

const QUICK_REPLIES = [
  'Avez-vous ce livre en stock ?',
  'Quels sont vos horaires ?',
  'Où en est ma commande ?',
  'Faites-vous la livraison à Rabat ?',
];

/**
 * Support thread.
 *
 * Messages sent while offline are kept in the outbox and rendered with a
 * pending clock rather than being silently dropped — the user always knows
 * whether the shop has actually received them.
 */
export default function ChatScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const messages = useNotificationStore((s) => s.messages);
  const sendMessage = useNotificationStore((s) => s.sendMessage);
  const online = useSyncStore((s) => s.online);

  const [draft, setDraft] = useState('');

  const send = (body: string) => {
    if (!body.trim()) return;
    sendMessage(body);
    setDraft('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Salawati — Support"
        subtitle={online ? 'En ligne · réponse < 1 h' : 'Hors ligne · messages en attente'}
        right={
          <View style={[styles.presence, { backgroundColor: online ? theme.colors.successSoft : theme.colors.warningSoft }]}>
            <View style={[styles.presenceDot, { backgroundColor: online ? theme.colors.success : theme.colors.warning }]} />
          </View>
        }
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + 56}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            <View style={styles.intro}>
              <Avatar name="Salawati Librairie" size={54} />
              <Text variant="title3" align="center">
                {PRIMARY_STORE.name}
              </Text>
              <Text variant="caption" color="muted" align="center">
                {PRIMARY_STORE.address} · {PRIMARY_STORE.openingHours}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 30).duration(260)}>
              <Bubble message={item} />
            </Animated.View>
          )}
        />

        {/* Quick replies */}
        <FlatList
          horizontal
          data={QUICK_REPLIES}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: spacing.sm, paddingBottom: spacing.md }}
          renderItem={({ item }) => <Chip label={item} onPress={() => send(item)} />}
        />

        <View
          style={[
            styles.composer,
            {
              backgroundColor: theme.colors.bgElevated,
              borderTopColor: theme.colors.border,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingHorizontal: gutter,
            },
          ]}
        >
          <View style={[styles.field, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Écrire un message…"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              accessibilityLabel="Message"
              style={[
                styles.input,
                { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
              ]}
            />
          </View>
          <PressableScale
            onPress={() => send(draft)}
            disabled={!draft.trim()}
            scaleTo={0.88}
            haptic="medium"
            accessibilityLabel="Envoyer"
            style={[
              styles.send,
              { backgroundColor: draft.trim() ? theme.colors.primary : theme.colors.surfaceSunken },
            ]}
          >
            <Ionicons
              name="arrow-up"
              size={19}
              color={draft.trim() ? theme.colors.onPrimary : theme.colors.textMuted}
            />
          </PressableScale>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const theme = useTheme();
  const mine = message.from === 'customer';

  return (
    <View style={[styles.bubbleRow, mine ? styles.mine : styles.theirs]}>
      <View
        style={[
          styles.bubble,
          mine
            ? { backgroundColor: theme.colors.primary, borderBottomRightRadius: radius.xs }
            : {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderWidth: StyleSheet.hairlineWidth * 2,
                borderBottomLeftRadius: radius.xs,
              },
        ]}
      >
        <Text variant="callout" style={{ color: mine ? theme.colors.onPrimary : theme.colors.text }}>
          {message.body}
        </Text>
        <View style={styles.meta}>
          <Text
            variant="caption"
            style={{ color: mine ? 'rgba(255,255,255,0.65)' : theme.colors.textMuted, fontSize: 10 }}
          >
            {formatTime(message.at)}
          </Text>
          {mine && (
            <Ionicons
              name={message.pending ? 'time-outline' : 'checkmark-done'}
              size={12}
              color="rgba(255,255,255,0.72)"
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  intro: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing['2xl'],
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  mine: {
    justifyContent: 'flex-end',
  },
  theirs: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    gap: 3,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-end',
  },
  presence: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presenceDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  field: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    maxHeight: 120,
  },
  input: {
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
