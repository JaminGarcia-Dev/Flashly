import { router } from 'expo-router';
import { Search, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDirectory } from '@/application/directory-store';
import { useSession } from '@/application/session-store';
import { useResponsive } from '@/application/use-responsive';
import { PersonRow } from '@/components/person-card';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';
import { EmptyState, SearchField, SegmentedControl, SheetHeader, Txt } from '@/components/ui';
import { space, usePalette } from '@/constants/theme';

type FilterTab = 'discover' | 'following';

export default function FindFriendsScreen() {
  const { student } = useSession();
  const { people, following, toggleFollow } = useDirectory();
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, shellStyle } = useResponsive();
  const kb = useAndroidKeyboardPadding(insets.bottom, { isModal: true });
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('discover');

  const peers = useMemo(() => {
    const uid = student?.uid;
    const base = people.filter((p) => p.id !== uid);
    const byTab = tab === 'following' ? base.filter((p) => following.includes(p.id)) : base;
    const q = query.trim().toLowerCase();
    if (!q) {
      // Sugerir primero a quienes aún no sigues en "Descubrir"
      if (tab === 'discover') {
        return [...byTab].sort((a, b) => Number(following.includes(a.id)) - Number(following.includes(b.id)));
      }
      return byTab;
    }
    return byTab.filter((p) => {
      const hay = `${p.name} ${p.career ?? ''} ${p.group ?? ''} ${p.bio ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [people, following, student?.uid, tab, query]);

  return (
    <View onLayout={kb.onLayout} style={[styles.screen, { backgroundColor: c.background }]}>
      <KeyboardAvoidingView
        style={[
          styles.screen,
          { paddingTop: Platform.OS === 'android' ? insets.top : 0, paddingBottom: kb.paddingBottom },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SheetHeader
        title="Buscar amigos"
        subtitle={`${following.length} siguiendo · ${Math.max(0, people.length - (student ? 1 : 0))} en campus`}
        onClose={() => router.back()}
        closeLabel="Cerrar"
      />

      <View style={[styles.controls, shellStyle(860), { paddingHorizontal: horizontalPadding }]}>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Buscar por nombre, carrera o grupo..."
          clearLabel="Limpiar"
        />
        <SegmentedControl<FilterTab>
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Explorar', value: 'discover' },
            { label: `Siguiendo (${following.length})`, value: 'following' },
          ]}
        />
      </View>

      <FlatList
        data={peers}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          shellStyle(860),
          { paddingHorizontal: horizontalPadding, paddingBottom: space.xxxl + insets.bottom + 16 },
        ]}
        ListHeaderComponent={
          peers.length > 0 ? (
            <Txt variant="footnote" color={c.secondary} style={styles.sectionLabel}>
              {query.trim()
                ? `${peers.length} ${peers.length === 1 ? 'resultado' : 'resultados'}`
                : tab === 'discover'
                  ? 'Compañeros sugeridos en tu campus'
                  : 'Personas que sigues'}
            </Txt>
          ) : null
        }
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            following={following.includes(item.id)}
            onToggleFollow={() => student && void toggleFollow(student.uid, item.id)}
            onPress={() => router.push(`/user/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={query.trim() ? <Search size={32} color={c.secondary} /> : <Users size={32} color={c.secondary} />}
            title={query.trim() ? 'Sin resultados' : tab === 'following' ? 'Aún no sigues a nadie' : 'No hay compañeros disponibles'}
            body={
              query.trim()
                ? 'Prueba buscando con otro nombre, carrera o grupo.'
                : tab === 'following'
                  ? 'Cambia a Explorar para encontrar y seguir a compañeros de tu campus.'
                  : 'Cuando más estudiantes se registren aparecerán aquí.'
            }
          />
        }
      />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: {
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    gap: space.sm,
  },
  sectionLabel: {
    marginBottom: space.xs,
    marginLeft: 4,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: space.xl,
    gap: space.sm,
  },
});
