import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Screen from '../../src/components/Screen';
import { Loading, Message } from '../../src/components/StateView';
import { getContent } from '../../src/services/api';
import { colors } from '../../src/constants/theme';

const sections = [
  { id: 'job', title: 'Online Jobs', empty: 'No active job opportunities are available right now.' },
  { id: 'review', title: 'App Reviews', empty: 'No app reviews have been published yet.' },
  { id: 'tip', title: 'Tech Tips', empty: 'No tech tips have been published yet.' },
];

export default function ContentList() {
  const params = useLocalSearchParams();
  const selected = sections.find((item) => item.id === params.type) || sections[0];
  const expiredOnly = params.expired === 'true' && selected.id === 'job';
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setItems(null); setError('');
    try { setItems((await getContent(selected.id, { limit: 50, ...(expiredOnly ? { expired: 'true' } : {}) })).data); }
    catch { setError('Could not load content. Check your connection and try again.'); }
  }, [selected.id, expiredOnly]);
  useEffect(() => { load(); }, [load]);

  return <Screen>
    <Text style={styles.brand}>Appora</Text>
    <View style={styles.tabs}>{sections.map((section) => <Pressable key={section.id} onPress={() => router.replace({ pathname: '/content', params: { type: section.id } })} style={[styles.tab, selected.id === section.id && styles.tabActive]}><Text style={[styles.tabText, selected.id === section.id && styles.tabTextActive]}>{section.title}</Text></Pressable>)}</View>
    {selected.id === 'job' && <View style={styles.tabs}><Pressable onPress={() => router.replace({ pathname: '/content', params: { type: 'job' } })} style={[styles.subtab, !expiredOnly && styles.subtabActive]}><Text style={[styles.subtabText, !expiredOnly && styles.tabTextActive]}>Active jobs</Text></Pressable><Pressable onPress={() => router.replace({ pathname: '/content', params: { type: 'job', expired: 'true' } })} style={[styles.subtab, expiredOnly && styles.subtabExpired]}><Text style={[styles.subtabText, expiredOnly && styles.expiredText]}>Expired jobs</Text></Pressable></View>}
    <Text style={styles.heading}>{expiredOnly ? 'Expired jobs' : selected.title}</Text>
    {error ? <Message title="Content unavailable" message={error} onRetry={load} /> : !items ? <Loading /> : items.length ? items.map((item) => <Pressable key={item.id} style={styles.card} onPress={() => router.push({ pathname: `/content/${item.id}`, params: expiredOnly ? { expired: 'true' } : {} })}>
      {item.cover_image_url ? <Image source={{ uri: item.cover_image_url }} style={styles.cover} /> : <View style={[styles.cover, styles.placeholder]}><Text style={styles.placeholderText}>{item.title.slice(0, 1)}</Text></View>}
      <View style={styles.copy}><View style={styles.titleRow}><Text style={styles.title}>{item.title}</Text>{item.featured && <Text style={styles.featured}>FEATURED</Text>}</View><Text style={styles.summary}>{item.summary}</Text>
        {item.content_type === 'job' && <Text style={[styles.meta, expiredOnly && styles.expiredText]}>{expiredOnly ? 'EXPIRED · ' : ''}{item.details.employer_name} · {item.details.location}{item.application_deadline ? ` · ${expiredOnly ? 'Deadline' : 'Apply by'} ${item.application_deadline}` : ''}</Text>}
        {item.content_type === 'review' && <Text style={styles.meta}>{item.details.app_name}{item.details.editorial_rating != null ? ` · Appora editorial rating ${item.details.editorial_rating}/5` : ''}</Text>}
        {item.content_type === 'tip' && <Text style={styles.meta}>{item.details.platform} · {item.details.difficulty}</Text>}
      </View>
    </Pressable>) : <Message title={`No ${selected.title.toLowerCase()} yet`} message={selected.empty} />}
  </Screen>;
}

const styles = StyleSheet.create({
  brand: { fontSize: 27, fontWeight: '800', color: colors.brand },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#e9eef7' },
  tabActive: { backgroundColor: colors.brand }, tabText: { fontSize: 12, color: colors.ink, fontWeight: '700' }, tabTextActive: { color: 'white' },
  subtab: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#eef2f7' }, subtabActive: { backgroundColor: '#dbeafe' }, subtabExpired: { backgroundColor: '#fee2e2' }, subtabText: { fontSize: 12, color: colors.ink, fontWeight: '700' }, expiredText: { color: '#b91c1c' },
  heading: { fontSize: 23, fontWeight: '800', color: colors.ink },
  card: { flexDirection: 'row', gap: 12, padding: 12, backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  cover: { width: 82, height: 82, borderRadius: 12 }, placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#e0e7ff' }, placeholderText: { fontSize: 30, fontWeight: '700', color: colors.brand },
  copy: { flex: 1, gap: 5 }, titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }, title: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: colors.ink }, featured: { fontSize: 9, color: '#92400e', fontWeight: '800' }, summary: { fontSize: 13, lineHeight: 18, color: colors.muted }, meta: { fontSize: 11, color: colors.brand, fontWeight: '600' },
});
