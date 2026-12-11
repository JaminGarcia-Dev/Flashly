import { router } from 'expo-router';
import { ExternalLink, MessageSquare, ShieldCheck, ShieldOff, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDirectory } from '@/application/directory-store';
import { useFlashWindow } from '@/application/use-flash-window';
import { useResponsive } from '@/application/use-responsive';
import { Avatar, Card, Chip, ChoiceChip, IconButton, SearchField, Txt, VerifiedBadge } from '@/components/ui';
import { UTSV_CAREERS } from '@/domain/academic-support';
import { filterAdminDirectory, resolvePersonCareer, type UserAdminFilter } from '@/domain/admin-dashboard';
import { formatSemesterLabel } from '@/domain/student';
import { radius, space, usePalette } from '@/constants/theme';

/** Directorio administrativo de estudiantes y docentes verificados con inspección rápida y DM directo. */
export const AdminUsersPanel = () => {
  const c = usePalette();
  const { isDesktop, isWide, isLargeFont, isExtraLargeFont } = useResponsive();
  const people = useDirectory((s) => s.people);
  const { window } = useFlashWindow(60_000);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<UserAdminFilter>('all');

  const filtered = useMemo(
    () => filterAdminDirectory(people, query, filter, window.id),
    [filter, people, query, window.id],
  );

  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Users size={20} color={c.tint} />
          <View style={{ flex: 1 }}>
            <Txt variant="title3" style={{ fontWeight: '800' }}>
              Directorio del Campus ({filtered.length} de {people.length})
            </Txt>
            <Txt variant="caption" color={c.secondary}>
              Consulta cuentas verificadas, carrera, racha publicada y abre ficha o chat directo.
            </Txt>
          </View>
        </View>

        <SearchField value={query} onChange={setQuery} placeholder="Buscar por nombre, grupo, carrera o cuatrimestre..." clearLabel="Borrar búsqueda" />

        <View style={styles.chipsRow}>
          <ChoiceChip label="Todos" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <ChoiceChip label="Admins" selected={filter === 'admins'} onPress={() => setFilter('admins')} />
          <ChoiceChip label="Publicaron hoy" selected={filter === 'published_today'} onPress={() => setFilter('published_today')} />
          <ChoiceChip label="Docentes / Sin carrera" selected={filter === 'no_career'} onPress={() => setFilter('no_career')} />
        </View>

        <View style={[styles.securityNote, { backgroundColor: c.fill, borderColor: c.separator }]}>
          <ShieldOff size={16} color={c.secondary} />
          <Txt variant="caption" color={c.secondary} style={{ flex: 1 }}>
            Por seguridad en `firestore.rules`, asignar o revocar permisos `isAdmin` solo se realiza desde Firebase Console / Admin SDK (evita escalamiento desde cliente).
          </Txt>
        </View>
      </Card>

      <View style={[styles.grid, isWide && styles.gridWide]}>
        {filtered.map((person) => {
          const resolvedCareer = resolvePersonCareer(person);
          const careerLabel = resolvedCareer ? UTSV_CAREERS[resolvedCareer]?.shortName ?? resolvedCareer : 'Docente / General';
          const publishedToday = Boolean(person.publishedDays?.includes(window.id));
          const cardWidth =
            !isWide || (isDesktop && isExtraLargeFont)
              ? '100%'
              : isDesktop
                ? '48.8%'
                : '48.5%';
          return (
            <Card
              key={person.id}
              style={[
                styles.userCard,
                { width: cardWidth, minWidth: 0, borderColor: c.separator },
              ]}>
              <View style={styles.userRow}>
                <Avatar name={person.name} uri={person.photoUrl} source={typeof person.avatar === 'number' ? person.avatar : undefined} size={46} ring frame={person.avatarFrame} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Txt variant="headline" numberOfLines={isLargeFont ? 2 : 1} style={{ fontWeight: '700', flexShrink: 1 }}>
                      {person.name || 'Sin nombre'}
                    </Txt>
                    {person.isAdmin ? <VerifiedBadge size={14} /> : null}
                  </View>
                  <Txt variant="caption" color={c.secondary} numberOfLines={isLargeFont ? 2 : 1}>
                    {person.group || 'Sin grupo'} · {careerLabel}{person.semester ? ` · ${formatSemesterLabel(person.semester)}` : ''}
                  </Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                    {person.isAdmin ? (
                      <Chip label="ADMIN" color={c.accentFill} textColor={c.accentText} icon={<ShieldCheck size={11} color={c.accentText} />} />
                    ) : null}
                    {publishedToday ? <Chip label="Publicó hoy" color={c.fill} textColor={c.accentText} /> : null}
                    {person.publishedDays?.length ? (
                      <Chip label={`${person.publishedDays.length} días`} color={c.fill} textColor={c.secondary} />
                    ) : null}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                  <IconButton
                    icon={<MessageSquare size={17} color={c.tint} />}
                    label={`Enviar DM a ${person.name}`}
                    variant="plain"
                    size={34}
                    onPress={() => router.push({ pathname: '/messages', params: { peerId: person.id, peerName: person.name } })}
                  />
                  <IconButton
                    icon={<ExternalLink size={17} color={c.label} />}
                    label={`Ver perfil de ${person.name}`}
                    variant="plain"
                    size={34}
                    onPress={() => router.push(`/user/${person.id}`)}
                  />
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      {filtered.length === 0 ? (
        <Card>
          <Txt variant="subhead" color={c.secondary} center>
            Ningún usuario coincide con el filtro actual.
          </Txt>
        </Card>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  grid: { gap: space.md },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap' },
  userCard: {
    padding: space.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
});
