import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { FilterChip } from '@/components/FilterChip';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SessionCard } from '@/components/SessionCard';
import { StatusView } from '@/components/StatusView';
import { bookedSessionIds, useMyBookingsQuery, useSessionsQuery } from '@/hooks/useTutorHubData';
import type { RootStackParamList } from '@/navigation/types';
import {
  CATEGORY_FILTERS,
  type CategoryFilter,
  type TutoringSession,
} from '@/types/tutoring';
import { describeDataError } from '@/utils/errors';
import { filterSessions } from '@/utils/filterSessions';
import { mapSessionRow } from '@/utils/mapSession';
import { colors, radius, spacing, typography } from '@/utils/theme';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function SessionsScreen() {
  const navigation = useNavigation<Navigation>();
  const sessionsQuery = useSessionsQuery();
  const bookingsQuery = useMyBookingsQuery();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');

  const bookedIds = useMemo(
    () => bookedSessionIds(bookingsQuery.data),
    [bookingsQuery.data],
  );

  const sessions = useMemo<TutoringSession[]>(
    () => (sessionsQuery.data ?? []).map((row) => mapSessionRow(row, bookedIds)),
    [sessionsQuery.data, bookedIds],
  );

  const visibleSessions = useMemo(
    () => filterSessions(sessions, query, category),
    [sessions, query, category],
  );

  const isFiltering = query.trim().length > 0 || category !== 'All';

  const handleRefresh = useCallback(() => {
    void sessionsQuery.refetch();
    void bookingsQuery.refetch();
  }, [sessionsQuery, bookingsQuery]);

  const openSession = useCallback(
    (session: TutoringSession) => {
      navigation.navigate('SessionDetails', { sessionId: session.id });
    },
    [navigation],
  );

  const clearFilters = useCallback(() => {
    setQuery('');
    setCategory('All');
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: TutoringSession }) => (
      <SessionCard session={item} onPress={() => openSession(item)} />
    ),
    [openSession],
  );

  const renderContent = () => {
    if (sessionsQuery.isLoading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.navy} />
          <Text style={styles.centeredText}>Loading sessions...</Text>
        </View>
      );
    }

    if (sessionsQuery.isError) {
      return (
        <View style={styles.centered}>
          <StatusView
            icon="📡"
            title="Cannot load sessions"
            message={describeDataError(sessionsQuery.error)}
          />
          <View style={styles.retry}>
            <PrimaryButton
              title="Try again"
              onPress={() => void sessionsQuery.refetch()}
            />
          </View>
        </View>
      );
    }

    return (
      <FlatList
        data={visibleSessions}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={sessionsQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.navy}
            colors={[colors.navy]}
          />
        }
        ListHeaderComponent={
          <View style={styles.countRow}>
            <Text style={styles.countText}>
              {visibleSessions.length}{' '}
              {visibleSessions.length === 1 ? 'session' : 'sessions'} available
            </Text>
          </View>
        }
        ListEmptyComponent={
          <StatusView
            icon="🔍"
            title="No sessions found"
            message={
              isFiltering
                ? 'Try another subject or tutor name, or pick a different category.'
                : 'No tutoring sessions are open right now. Pull down to refresh.'
            }
          />
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.brand}>TutorHub</Text>
        <Text style={styles.campus}>USTP Villanueva Campus</Text>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search subject or tutor"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {query.length > 0 ? (
          <Ionicons
            name="close-circle"
            size={18}
            color={colors.textMuted}
            onPress={() => setQuery('')}
          />
        ) : null}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {CATEGORY_FILTERS.map((filter) => (
            <FilterChip
              key={filter}
              label={filter}
              selected={category === filter}
              onPress={() => setCategory(filter)}
            />
          ))}
        </ScrollView>
      </View>

      {renderContent()}

      {isFiltering ? (
        <View style={styles.clearBar}>
          <Text
            style={styles.clearText}
            onPress={clearFilters}
            accessibilityRole="button"
          >
            Clear filters
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  brand: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textOnDark,
    letterSpacing: 0.3,
  },
  campus: {
    marginTop: 2,
    fontSize: typography.small,
    color: '#B9C8DE',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: -spacing.lg,
    height: 46,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 14,
    color: colors.text,
  },
  chipRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  countText: {
    fontSize: typography.small,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  centeredText: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.textMuted,
  },
  retry: {
    alignSelf: 'stretch',
    paddingHorizontal: spacing.xl,
  },
  clearBar: {
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
});
