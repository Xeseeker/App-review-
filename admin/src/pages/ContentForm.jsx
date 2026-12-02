import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api, { messageFrom } from '../services/api';

const label = { job: 'Online Job', review: 'App Review', tip: 'Tech Tip' };
const slugify = (value) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const defaults = {
  job: { employer_name: '', location: '', application_url: '', employment_type: '', salary_information: '', required_qualifications: '', required_skills: [], contact_information: '', source_url: '' },
  review: { app_name: '', app_description: '', google_play_url: '', developer_name: '', app_category: '', editorial_rating: null, key_features: [], advantages: [], disadvantages: [], related_images: [] },
  tip: { platform: 'Android', tags: [], difficulty: 'beginner', steps: [], related_images: [], source_url: '' },
};
const blankFor = (type) => ({ content_type: type, title: '', slug: '', summary: '', body: '', cover_image_url: null, status: 'draft', featured: false, published_at: null, application_deadline: null, details: { ...defaults[type] } });
const listValue = (value) => Array.isArray(value) ? value.join('\n') : '';

function Field({ label: title, children, hint }) { return <label className="label block">{title}{children}{hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}</label>; }
function Input({ value, onChange, ...props }) { return <input value={value ?? ''} onChange={(event) => onChange(event.target.value)} {...props} />; }
function Textarea({ value, onChange, ...props }) { return <textarea value={value ?? ''} onChange={(event) => onChange(event.target.value)} {...props} />; }

export default function ContentForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const previewOnly = params.get('preview') === '1';
  const initialType = ['job', 'review', 'tip'].includes(params.get('type')) ? params.get('type') : 'job';
  const [form, setForm] = useState(blankFor(initialType));
  const [cover, setCover] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(Boolean(id));
  const isEditing = Boolean(id);

  useEffect(() => {
    if (!id) { setLoadingRecord(false); return; }
    setLoadingRecord(true);
    api.get(`/admin/content/${id}`).then((response) => setForm(response.data.data)).catch((reason) => setError(messageFrom(reason))).finally(() => setLoadingRecord(false));
  }, [id]);

  const title = useMemo(() => `${previewOnly ? 'Preview' : isEditing ? 'Edit' : 'Create'} ${label[form.content_type] || 'Content'}`, [previewOnly, isEditing, form.content_type]);
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function updateDetail(key, value) { setForm((current) => ({ ...current, details: { ...current.details, [key]: value } })); }
  function setList(key, value) { updateDetail(key, value.split('\n').map((item) => item.trim()).filter(Boolean)); }
  function changeType(type) { setForm(blankFor(type)); }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    const payload = { ...form, application_deadline: form.content_type === 'job' ? form.application_deadline || null : null, details: { ...form.details } };
    let savedItem = null;
    try {
      const response = isEditing ? await api.put(`/admin/content/${id}`, payload) : await api.post('/admin/content', payload);
      const saved = response.data.data;
      savedItem = saved;
      if (cover) {
        const body = new FormData(); body.append('poster', cover);
        await api.post(`/admin/content/${saved.id}/cover`, body);
      }
      setNotice(form.status === 'published' ? 'Content published.' : form.status === 'archived' ? 'Content archived.' : 'Draft saved.');
      navigate('/content', { replace: true, state: { notice: `${label[form.content_type]} saved.` } });
    } catch (reason) {
      if (savedItem) navigate('/content', { replace: true, state: { error: `Content was saved, but cover upload failed: ${messageFrom(reason)}` } });
      else setError(messageFrom(reason));
    }
    finally { setSaving(false); }
  }

  if (previewOnly) return <div className="mx-auto max-w-3xl"><div className="mb-5 flex justify-between"><h1 className="text-3xl font-bold">Content preview</h1><Link className="button-secondary" to={`/content/${id}`}>Back to edit</Link></div>{error && <p className="error">{error}</p>}{loadingRecord ? <p>Loading preview…</p> : !form.id ? null : <article className="card space-y-4">{form.cover_image_url && <img src={form.cover_image_url} alt="" className="max-h-80 w-full rounded-xl object-cover" />}<span className="text-sm font-semibold uppercase text-brand">{label[form.content_type]} · {form.status}</span><h2 className="text-3xl font-bold">{form.title}</h2><p className="text-lg text-slate-600">{form.summary}</p><pre className="whitespace-pre-wrap font-sans leading-7">{form.body}</pre><dl className="grid gap-2 border-t pt-4 sm:grid-cols-2">{Object.entries(form.details || {}).filter(([, value]) => value !== '' && value != null && (!Array.isArray(value) || value.length)).map(([key, value]) => <div key={key}><dt className="text-xs font-semibold uppercase text-slate-500">{key.replaceAll('_', ' ')}</dt><dd className="text-slate-800">{Array.isArray(value) ? value.join(', ') : String(value)}</dd></div>)}</dl>{form.application_deadline && <p>Application deadline: {form.application_deadline}</p>}</article>}</div>;
  if (loadingRecord) return <p className="p-8 text-center text-slate-500">Loading content…</p>;
  if (id && !form.id) return <div className="card"><p className="error">{error || 'Content not found.'}</p><Link className="button-secondary mt-4 inline-block" to="/content">Back to content</Link></div>;

  return <div className="mx-auto max-w-4xl">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-slate-600">Drafts are private until published.</p></div><div className="flex gap-2"><button type="button" className="button-secondary" onClick={() => setShowPreview((value) => !value)}>{showPreview ? 'Hide preview' : 'Preview'}</button><Link className="button-secondary" to="/content">Cancel</Link></div></div>
    {notice && <p role="status" className="mb-3 text-sm text-green-700">{notice}</p>}{error && <p className="error mb-3">{error}</p>}
    <form className="card space-y-5" onSubmit={submit}>
      <Field label="Content type"><select required disabled={isEditing} value={form.content_type} onChange={(event) => changeType(event.target.value)}><option value="job">Online Jobs</option><option value="review">App Reviews</option><option value="tip">Tech Tips</option></select></Field>
      <div className="grid gap-4 md:grid-cols-2"><Field label={form.content_type === 'job' ? 'Job title' : form.content_type === 'review' ? 'Review title' : 'Tip title'}><Input required maxLength={180} value={form.title} onChange={(value) => { update('title', value); if (!form.slug || form.slug === slugify(form.title)) update('slug', slugify(value)); }} /></Field><Field label="URL slug"><Input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(value) => update('slug', value)} /></Field></div>
      <Field label="Short summary"><Textarea required rows={2} maxLength={500} value={form.summary} onChange={(value) => update('summary', value)} /></Field>
      <Field label={form.content_type === 'tip' ? 'Full article / instructions' : form.content_type === 'review' ? 'Full review' : 'Job description'} hint="Plain text or Markdown is supported: use # headings, numbered lines, and - bullets."><Textarea required rows={10} maxLength={30000} value={form.body} onChange={(value) => update('body', value)} /></Field>
      <div className="grid gap-4 md:grid-cols-2"><Field label="Cover image (JPEG, PNG, or WebP; 5 MB max)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setCover(event.target.files?.[0] || null)} /></Field><Field label="Or cover image HTTPS URL"><Input type="url" value={form.cover_image_url} onChange={(value) => update('cover_image_url', value || null)} placeholder="https://…" /></Field></div>
      {form.content_type === 'job' && <>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Organization / employer"><Input required value={form.details.employer_name} onChange={(value) => updateDetail('employer_name', value)} /></Field><Field label="Location"><Input required value={form.details.location} onChange={(value) => updateDetail('location', value)} /></Field></div>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Application URL"><Input required type="url" value={form.details.application_url} onChange={(value) => updateDetail('application_url', value)} /></Field><Field label="Employment type"><select value={form.details.employment_type} onChange={(event) => updateDetail('employment_type', event.target.value)}><option value="">Not specified</option>{['full-time', 'part-time', 'contract', 'internship', 'remote'].map((item) => <option key={item}>{item}</option>)}</select></Field></div>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Application deadline (optional)"><Input type="date" value={form.application_deadline || ''} onChange={(value) => update('application_deadline', value || null)} /></Field><Field label="Salary information (optional)"><Input value={form.details.salary_information} onChange={(value) => updateDetail('salary_information', value)} /></Field></div>
        <Field label="Required qualifications (optional)"><Textarea rows={3} value={form.details.required_qualifications} onChange={(value) => updateDetail('required_qualifications', value)} /></Field><Field label="Required skills (one per line)"><Textarea rows={3} value={listValue(form.details.required_skills)} onChange={(value) => setList('required_skills', value)} /></Field><Field label="Contact information (optional)"><Input value={form.details.contact_information} onChange={(value) => updateDetail('contact_information', value)} /></Field><Field label="Source/reference URL (optional)"><Input type="url" value={form.details.source_url} onChange={(value) => updateDetail('source_url', value)} /></Field>
      </>}
      {form.content_type === 'review' && <>
        <div className="grid gap-4 md:grid-cols-2"><Field label="App name"><Input required value={form.details.app_name} onChange={(value) => updateDetail('app_name', value)} /></Field><Field label="Developer"><Input value={form.details.developer_name} onChange={(value) => updateDetail('developer_name', value)} /></Field></div>
        <Field label="App description"><Textarea required rows={3} value={form.details.app_description} onChange={(value) => updateDetail('app_description', value)} /></Field>
        <div className="grid gap-4 md:grid-cols-3"><Field label="Google Play listing URL"><Input required type="url" value={form.details.google_play_url} onChange={(value) => updateDetail('google_play_url', value)} /></Field><Field label="App category"><Input value={form.details.app_category} onChange={(value) => updateDetail('app_category', value)} /></Field><Field label="Appora editorial rating (0–5, optional)"><Input type="number" min="0" max="5" step="0.1" value={form.details.editorial_rating ?? ''} onChange={(value) => updateDetail('editorial_rating', value === '' ? null : Number(value))} /></Field></div>
        <Field label="Key features (one per line)"><Textarea rows={3} value={listValue(form.details.key_features)} onChange={(value) => setList('key_features', value)} /></Field><div className="grid gap-4 md:grid-cols-2"><Field label="Advantages (one per line)"><Textarea rows={3} value={listValue(form.details.advantages)} onChange={(value) => setList('advantages', value)} /></Field><Field label="Disadvantages (one per line)"><Textarea rows={3} value={listValue(form.details.disadvantages)} onChange={(value) => setList('disadvantages', value)} /></Field></div>
      </>}
      {form.content_type === 'tip' && <>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Device or platform"><select value={form.details.platform} onChange={(event) => updateDetail('platform', event.target.value)}>{['Android', 'Samsung', 'General technology', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Difficulty"><select value={form.details.difficulty} onChange={(event) => updateDetail('difficulty', event.target.value)}>{['beginner', 'intermediate', 'advanced'].map((item) => <option key={item}>{item}</option>)}</select></Field></div>
        <Field label="Step-by-step instructions (one step per line)"><Textarea rows={5} value={listValue(form.details.steps)} onChange={(value) => setList('steps', value)} /></Field><Field label="Tags (one per line)"><Textarea rows={3} value={listValue(form.details.tags)} onChange={(value) => setList('tags', value)} /></Field><Field label="Related image URLs (one HTTPS URL per line)"><Textarea rows={3} value={listValue(form.details.related_images)} onChange={(value) => setList('related_images', value)} /></Field><Field label="Reference/source URL (optional)"><Input type="url" value={form.details.source_url} onChange={(value) => updateDetail('source_url', value)} /></Field>
      </>}
      <div className="grid gap-4 border-t pt-4 md:grid-cols-2"><Field label="Publication status"><select value={form.status} onChange={(event) => update('status', event.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field><Field label="Publication date (optional)"><Input type="date" value={form.published_at ? form.published_at.slice(0, 10) : ''} onChange={(value) => update('published_at', value ? `${value}T00:00:00.000Z` : null)} hint="If blank, Appora records the time it is published." /></Field>{form.content_type === 'job' && <Field label="Application deadline state"><span className="block rounded-lg bg-slate-50 px-3 py-2 text-sm">{form.application_deadline ? form.application_deadline < new Date().toISOString().slice(0, 10) ? 'Expired — excluded from active public jobs; update the deadline before republishing.' : 'Active until the specified deadline.' : 'No deadline set.'}</span></Field>}</div>
      <label className="flex items-center gap-3"><input className="h-5 w-5" type="checkbox" checked={form.featured} onChange={(event) => update('featured', event.target.checked)} /><span className="text-sm font-medium">Featured content</span></label>
      <div className="flex flex-wrap gap-3"><button className="button" disabled={saving}>{saving ? 'Saving…' : form.status === 'published' ? 'Save and publish' : 'Save content'}</button>{isEditing && <Link className="button-secondary" to={`/content/${id}?preview=1`}>Preview content</Link>}<Link className="button-secondary" to="/content">Cancel</Link></div>
    </form>
    {showPreview && <article className="card mt-5 space-y-4"><p className="text-xs font-bold uppercase text-brand">Preview · {label[form.content_type]} · {form.status}</p>{form.cover_image_url && <img src={form.cover_image_url} alt="" className="max-h-80 w-full rounded-xl object-cover" />}<h2 className="text-3xl font-bold">{form.title || 'Untitled content'}</h2><p className="text-lg text-slate-600">{form.summary}</p><pre className="whitespace-pre-wrap font-sans leading-7">{form.body}</pre><p className="text-sm text-slate-600">{Object.entries(form.details || {}).filter(([, value]) => value !== '' && value != null && (!Array.isArray(value) || value.length)).map(([key, value]) => `${key.replaceAll('_', ' ')}: ${Array.isArray(value) ? value.join(', ') : String(value)}`).join(' · ')}</p></article>}
  </div>;
}
