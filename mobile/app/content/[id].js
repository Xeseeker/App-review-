import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Screen from '../../src/components/Screen';
import { Loading, Message } from '../../src/components/StateView';
import { getContentItem } from '../../src/services/api';
import { colors } from '../../src/constants/theme';

const headings = { job: 'Online Job', review: 'App Review', tip: 'Tech Tip' };

function ArticleBody({ value }) {
  return <View style={styles.article}>{(value || '').split(/\r?\n/).map((line, index) => {
    const text = line.trim();
    if (!text) return <View key={index} style={styles.lineSpace} />;
    if (text.startsWith('### ')) return <Text key={index} style={styles.subheading}>{text.slice(4)}</Text>;
    if (text.startsWith('## ')) return <Text key={index} style={styles.subheading}>{text.slice(3)}</Text>;
    if (text.startsWith('# ')) return <Text key={index} style={styles.subheading}>{text.slice(2)}</Text>;
    if (/^[-*]\s/.test(text)) return <Text key={index} style={styles.bullet}>•  {text.slice(2)}</Text>;
    if (/^\d+[.)]\s/.test(text)) return <Text key={index} style={styles.bullet}>{text}</Text>;
    return <Text key={index} style={styles.paragraph}>{text}</Text>;
  })}</View>;
}

export default function ContentDetails() {
  const { id, expired: expiredParam } = useLocalSearchParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try { setItem(await getContentItem(id, expiredParam === 'true' ? { expired: 'true' } : {})); }
    catch { setError('This content is unavailable. It may have expired or been unpublished.'); }
  }, [id, expiredParam]);
  useEffect(() => { load(); }, [load]);

  async function openExternal(url) {
    try { await Linking.openURL(url); }
    catch { setError('Could not open that link on this device.'); }
  }

  if (error) return <Screen><Message title="Content unavailable" message={error} onRetry={load} /></Screen>;
  if (!item) return <Screen><Loading /></Screen>;
  const details = item.details || {};
  const externalUrl = item.content_type === 'job' ? details.application_url : details.google_play_url;
  const expiredJob = item.content_type === 'job' && item.application_deadline && item.application_deadline < new Date().toISOString().slice(0, 10);

  return <Screen>
    {item.cover_image_url && <Image source={{ uri: item.cover_image_url }} style={styles.cover} />}
    <Text style={[styles.type, expiredJob && styles.expired]}>{expiredJob ? 'EXPIRED JOB' : headings[item.content_type]}{item.featured ? ' · Featured' : ''}</Text>
    <Text style={styles.title}>{item.title}</Text>
    <Text style={styles.summary}>{item.summary}</Text>
    {item.content_type === 'job' && <View style={styles.info}><Info label="Employer" value={details.employer_name} /><Info label="Location" value={details.location} /><Info label="Employment type" value={details.employment_type} /><Info label="Salary" value={details.salary_information} /><Info label="Application deadline" value={item.application_deadline} /><Info label="Required qualifications" value={details.required_qualifications} /><Info label="Skills" value={(details.required_skills || []).join(', ')} /><Info label="Contact" value={details.contact_information} />{item.application_deadline && item.application_deadline < new Date().toISOString().slice(0, 10) && <Text style={styles.expired}>This job posting has expired.</Text>}</View>}
    {item.content_type === 'review' && <View style={styles.info}><Info label="App" value={details.app_name} /><Info label="Developer" value={details.developer_name} /><Info label="Category" value={details.app_category} />{details.editorial_rating != null && <Info label="Appora editorial rating (out of 5)" value={String(details.editorial_rating)} />}<Info label="Key features" value={(details.key_features || []).join(' · ')} /><Info label="Advantages" value={(details.advantages || []).join(' · ')} /><Info label="Disadvantages" value={(details.disadvantages || []).join(' · ')} /></View>}
    {item.content_type === 'tip' && <View style={styles.info}><Info label="Platform" value={details.platform} /><Info label="Difficulty" value={details.difficulty} /><Info label="Tags" value={(details.tags || []).join(', ')} />{details.steps?.length > 0 && <View><Text style={styles.infoLabel}>Steps</Text>{details.steps.map((step, index) => <Text key={index} style={styles.step}>{index + 1}. {step}</Text>)}</View>}</View>}
    {item.content_type === 'review' && <><Text style={styles.sectionTitle}>About the app</Text><Text style={styles.paragraph}>{details.app_description}</Text></>}
    {item.body && <><Text style={styles.sectionTitle}>{item.content_type === 'job' ? 'Job description' : item.content_type === 'review' ? 'Full review' : 'Instructions'}</Text><ArticleBody value={item.body} /></>}
    {details.related_images?.map((url, index) => <Image key={url + index} source={{ uri: url }} style={styles.relatedImage} />)}
    {error ? <Text style={styles.error}>{error}</Text> : null}
    {externalUrl && !expiredJob && <Pressable style={styles.action} onPress={() => openExternal(externalUrl)}><Text style={styles.actionText}>{item.content_type === 'job' ? 'Apply for this job' : 'View official Google Play listing'}</Text></Pressable>}
  </Screen>;
}

function Info({ label, value }) { if (!value) return null; return <View><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>; }

const styles = StyleSheet.create({
  cover: { width: '100%', height: 220, borderRadius: 18, backgroundColor: '#e2e8f0' },
  type: { fontSize: 12, fontWeight: '800', color: colors.brand, textTransform: 'uppercase' }, title: { fontSize: 28, fontWeight: '800', lineHeight: 34, color: colors.ink }, summary: { fontSize: 17, lineHeight: 24, color: colors.muted },
  info: { gap: 12, borderRadius: 14, backgroundColor: '#f1f5f9', padding: 14 }, infoLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', color: colors.muted }, infoValue: { marginTop: 3, fontSize: 15, lineHeight: 21, color: colors.ink }, step: { marginTop: 8, fontSize: 15, lineHeight: 22, color: colors.ink },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: colors.ink, marginTop: 6 }, article: { gap: 6 }, paragraph: { fontSize: 16, lineHeight: 25, color: colors.ink }, subheading: { marginTop: 8, fontSize: 19, fontWeight: '800', lineHeight: 26, color: colors.ink }, bullet: { paddingLeft: 8, fontSize: 16, lineHeight: 24, color: colors.ink }, lineSpace: { height: 6 },
  action: { alignItems: 'center', padding: 16, borderRadius: 14, backgroundColor: colors.brand }, actionText: { color: 'white', fontSize: 16, fontWeight: '800' }, expired: { color: '#b91c1c', fontWeight: '700' }, error: { color: '#b91c1c' }, relatedImage: { width: '100%', height: 220, borderRadius: 16 },
});
