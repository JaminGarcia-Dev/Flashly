import { router } from 'expo-router';
import { Check, ChevronLeft, MessageSquare, UserCheck, Users, X } from 'lucide-react-native';
import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, IconButton, PressableScale, SearchField, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import type { Classmate } from '@/domain/classmate';
import { formatMessagePreview, type DirectConversation } from '@/domain/direct-message';
import { isProfileNoteActive } from '@/domain/personalization';

type ConversationsListProps = {
  myUid: string;
  activeTab: 'friends' | 'requests';
  onChangeTab: (tab: 'friends' | 'requests') => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  debouncedSearch: string;
  people: Classmate[];
  friendsConversations: DirectConversation[];
  requestsConversations: DirectConversation[];
  resolvePeerAvatar: (peerId?: string, fallback?: string) => string | undefined;
  onSelectConversation: (conv: DirectConversation) => void;
  onOpenChatWithPerson: (person: Classmate) => void;
  onAcceptRequest: (peerId: string) => void;
  onRejectRequest: (peerId: string) => void;
};

/**
 * Vista de bandeja de entrada de mensajes directos con búsqueda de compañeros y pestañas Amigos / Solicitudes.
 */
export const ConversationsList = ({
  myUid,
  activeTab,
  onChangeTab,
  searchQuery,
  onChangeSearch,
  debouncedSearch,
  people,
  friendsConversations,
  requestsConversations,
  resolvePeerAvatar,
  onSelectConversation,
  onOpenChatWithPerson,
  onAcceptRequest,
  onRejectRequest,
}: ConversationsListProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();

  const listData = activeTab === 'friends' ? friendsConversations : requestsConversations;
  const normalizedQuery = debouncedSearch.trim().toLowerCase();
  const matchingPeople = normalizedQuery
    ? people.filter(
        (p) =>
          p.id !== myUid &&
          (p.name.toLowerCase().includes(normalizedQuery) || (p.group ?? '').toLowerCase().includes(normalizedQuery)),
      )
    : [];

  return (
    <>
      <View style={styles.header}>
        <IconButton
          icon={<ChevronLeft size={24} color={c.label} />}
          label="Regresar"
          variant="plain"
          size={40}
          onPress={() => router.back()}
        />
        <View style={{ flex: 1 }}>
          <Txt variant="title2">Mensajes</Txt>
          <Txt variant="footnote" color={c.secondary}>
            Tus chats privados con compañeros
          </Txt>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <SearchField
          value={searchQuery}
          onChange={onChangeSearch}
          placeholder="Buscar compañero por nombre o grupo..."
          clearLabel="Limpiar"
        />
      </View>

      {normalizedQuery ? (
        <FlatList
          data={matchingPeople}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: space.xl,
            gap: space.sm,
            paddingBottom: space.xxxl + insets.bottom,
          }}
          ListEmptyComponent={
            <Txt variant="subhead" color={c.secondary} center style={styles.emptySearch}>
              No encontramos compañeros con &ldquo;{searchQuery.trim()}&rdquo;.
            </Txt>
          }
          renderItem={({ item }) => (
            <PressableScale
              onPress={() => onOpenChatWithPerson(item)}
              style={[styles.convCard, { backgroundColor: c.card, borderColor: c.separator }]}>
              <Avatar name={item.name} uri={item.photoUrl} source={item.avatar} size={44} ring frame={item.avatarFrame} />
              <View style={styles.convMeta}>
                <Txt variant="headline">{item.name}</Txt>
                {isProfileNoteActive(item.profileNote, item.profileNoteUpdatedAt) ? (
                  <Txt variant="caption" color={c.accentText} numberOfLines={1}>
                    💭 {item.profileNote?.trim()}
                  </Txt>
                ) : item.group ? (
                  <Txt variant="footnote" color={c.secondary}>
                    {item.group}
                  </Txt>
                ) : null}
              </View>
              <MessageSquare size={18} color={c.tint} />
            </PressableScale>
          )}
        />
      ) : (
        <>
          <View style={[styles.tabBar, { borderBottomColor: c.separator }]}>
            <PressableScale
              onPress={() => onChangeTab('friends')}
              style={[
                styles.tabBtn,
                activeTab === 'friends' && [styles.activeTabBtn, { borderBottomColor: c.accentText }],
              ]}>
              <View style={styles.tabInner}>
                <Users size={16} color={activeTab === 'friends' ? c.accentText : c.secondary} />
                <Txt
                  variant="subhead"
                  style={{
                    color: activeTab === 'friends' ? c.label : c.secondary,
                    fontWeight: activeTab === 'friends' ? '800' : '500',
                  }}>
                  Amigos ({friendsConversations.length})
                </Txt>
                {friendsConversations.reduce((sum, item) => sum + (item.unreadCount > 0 ? 1 : 0), 0) > 0 ? (
                  <View style={[styles.pillBadge, { backgroundColor: c.accentText }]}>
                    <Txt variant="caption" style={styles.badgeNum}>
                      {friendsConversations.reduce((sum, item) => sum + (item.unreadCount > 0 ? 1 : 0), 0)}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </PressableScale>

            <PressableScale
              onPress={() => onChangeTab('requests')}
              style={[
                styles.tabBtn,
                activeTab === 'requests' && [styles.activeTabBtn, { borderBottomColor: c.accentText }],
              ]}>
              <View style={styles.tabInner}>
                <UserCheck size={16} color={activeTab === 'requests' ? c.accentText : c.secondary} />
                <Txt
                  variant="subhead"
                  style={{
                    color: activeTab === 'requests' ? c.label : c.secondary,
                    fontWeight: activeTab === 'requests' ? '800' : '500',
                  }}>
                  Solicitudes
                </Txt>
                {requestsConversations.length > 0 ? (
                  <View style={[styles.pillBadge, { backgroundColor: c.accentText }]}>
                    <Txt variant="caption" style={styles.badgeNum}>
                      {requestsConversations.length}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </PressableScale>
          </View>

          <FlatList
            data={listData}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: space.xl, gap: space.md, paddingBottom: space.xxxl + insets.bottom }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <View style={[styles.emptyIconCircle, { backgroundColor: c.fill }]}>
                  {activeTab === 'friends' ? (
                    <MessageSquare size={32} color={c.secondary} />
                  ) : (
                    <UserCheck size={32} color={c.secondary} />
                  )}
                </View>
                <Txt variant="headline" center>
                  {activeTab === 'friends'
                    ? 'No tienes conversaciones con amigos aún'
                    : 'No tienes solicitudes de mensaje pendientes'}
                </Txt>
                <Txt variant="subhead" color={c.secondary} center style={styles.emptyBody}>
                  {activeTab === 'friends'
                    ? 'Conecta con tus compañeros de campus para comenzar un chat privado.'
                    : 'Cuando alguien que no tengas como amigo te envíe un mensaje, aparecerá aquí para que lo aceptes.'}
                </Txt>
                {activeTab === 'friends' ? (
                  <>
                    <Button
                      title="Descubrir compañeros"
                      onPress={() => router.push('/(tabs)/discover')}
                      style={{ marginTop: space.sm }}
                    />
                    {people.filter((p) => p.id !== myUid).length > 0 ? (
                      <View style={{ width: '100%', gap: space.xs, marginTop: space.md }}>
                        <Txt variant="caption" color={c.secondary} center style={{ fontWeight: '700' }}>
                          O toca a un compañero para escribirle al instante:
                        </Txt>
                        {people
                          .filter((p) => p.id !== myUid)
                          .slice(0, 4)
                          .map((person) => (
                            <PressableScale
                              key={person.id}
                              onPress={() => onOpenChatWithPerson(person)}
                              style={[styles.convCard, { backgroundColor: c.card, borderColor: c.separator }]}>
                              <Avatar name={person.name} uri={person.photoUrl} source={person.avatar} size={40} ring frame={person.avatarFrame} />
                              <View style={styles.convMeta}>
                                <Txt variant="headline" numberOfLines={1}>{person.name}</Txt>
                                <Txt variant="caption" color={c.secondary} numberOfLines={1}>
                                  {person.group || 'Comunidad UTSV'}
                                </Txt>
                              </View>
                              <MessageSquare size={18} color={c.tint} />
                            </PressableScale>
                          ))}
                      </View>
                    ) : null}
                  </>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <PressableScale
                onPress={() => onSelectConversation(item)}
                style={[styles.convCard, { backgroundColor: c.card, borderColor: c.separator }]}>
                <Avatar name={item.peerName} uri={resolvePeerAvatar(item.peerId, item.peerAvatar)} size={48} ring />
                <View style={styles.convMeta}>
                  <View style={styles.convTopRow}>
                    <Txt variant="headline">{item.peerName}</Txt>
                    {item.unreadCount > 0 ? (
                      <View style={[styles.unreadBadge, { backgroundColor: c.accentText }]}>
                        <Txt variant="caption" style={styles.badgeNum}>
                          {item.unreadCount}
                        </Txt>
                      </View>
                    ) : null}
                  </View>
                  <Txt variant="footnote" color={c.secondary} numberOfLines={1}>
                    {formatMessagePreview(item.lastMessage)}
                  </Txt>
                </View>

                {activeTab === 'requests' ? (
                  <View style={styles.requestActions}>
                    <IconButton
                      icon={<X size={16} color="#FF3B30" />}
                      label="Rechazar"
                      variant="plain"
                      size={36}
                      onPress={() => onRejectRequest(item.peerId)}
                    />
                    <IconButton
                      icon={<Check size={16} color="#000000" />}
                      label="Aceptar"
                      variant="fill"
                      size={36}
                      style={{ backgroundColor: c.accentText }}
                      onPress={() => onAcceptRequest(item.peerId)}
                    />
                  </View>
                ) : null}
              </PressableScale>
            )}
          />
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  searchWrap: {
    paddingHorizontal: space.xl,
    paddingBottom: space.sm,
  },
  emptySearch: {
    paddingVertical: space.xl,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.xl,
  },
  tabBtn: {
    paddingVertical: space.md,
    marginRight: space.xl,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabBtn: {
    borderBottomWidth: 2,
  },
  tabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
  },
  badgeNum: {
    color: '#000000',
    fontWeight: '900',
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  convMeta: {
    flex: 1,
    gap: 2,
  },
  convTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  unreadBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  requestActions: {
    flexDirection: 'row',
    gap: space.xs,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: space.xxl,
    gap: space.md,
  },
  emptyBody: {
    maxWidth: 300,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
