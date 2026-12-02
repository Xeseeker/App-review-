import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api, { messageFrom } from '../services/api';

const types = [
  { id: '', label: 'All Content' },
  { id: 'job', label: 'Online Jobs' },
  { id: 'review', label: 'App Reviews' },
  { id: 'tip', label: 'Tech Tips' },
];
const labels = { job: 'Online Job', review: 'App Review', tip: 'Tech Tip' };
const statusClass = { draft: 'bg-yellow-100 text-yellow-800', published: 'bg-green-100 text-green-800', archived: 'bg-slate-100 text-slate-700' };
const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : '—';

export default function ContentManagement() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState(params.get('search') || '');
  const [status, setStatus] = useState(params.get('status') || '');
  const [sort, setSort] = useState(params.get('sort') || 'newest');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const type = params.get('type') || '';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/content', { params: { ...(type ? { type } : {}), ...(status ? { status } : {}), ...(search ? { search } : {}), sort, page, limit: 50 } });
      setItems(response.data.data);
      setPagination(response.data.pagination);
    } catch (reason) {
      setError(messageFrom(reason));
    } finally {
      setLoading(false);
    }
  }, [type, status, search, sort, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (location.state?.notice) setNotice(location.state.notice); if (location.state?.error) setError(location.state.error); }, [location.state]);

  function selectType(value) {
    const next = new URLSearchParams(params);
    value ? next.set('type', value) : next.delete('type');
    setPage(1);
    setParams(next);
  }

  async function changeStatus(item) {
    const next = item.status === 'published' ? 'draft' : 'published';
    try {
      await api.patch(`/admin/content/${item.id}/status`, { status: next });
      setNotice(`${labels[item.content_type]} ${next === 'published' ? 'published' : 'saved as draft'}.`);
      load();
    } catch (reason) { setError(messageFrom(reason)); }
  }

  async function archive(item) {
    try {
      await api.patch(`/admin/content/${item.id}/status`, { status: 'archived' });
      setNotice(`${labels[item.content_type]} archived.`);
      load();
    } catch (reason) { setError(messageFrom(reason)); }
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/content/${item.id}`);
      setNotice('Content deleted.');
      load();
    } catch (reason) { setError(messageFrom(reason)); }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold text-slate-900">Content Management</h1><p className="mt-1 text-slate-600">Create and publish jobs, app reviews, and tech tips.</p></div>
        <Link className="button" to={`/content/new${type ? `?type=${type}` : ''}`}>Create content</Link>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {types.map((entry) => <button key={entry.id || 'all'} onClick={() => selectType(entry.id)} className={`rounded-full px-4 py-2 text-sm ${entry.id === type ? 'bg-brand text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}>{entry.label}</button>)}
      </div>
      <section className="card">
        <div className="mb-4 grid gap-3 md:grid-cols-[1fr_180px_180px_auto]">
          <input aria-label="Search content" placeholder="Search titles and summaries" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} onKeyDown={(event) => event.key === 'Enter' && load()} />
          <select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select>
          <select aria-label="Sort content" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
          <button className="button-secondary" onClick={() => { setPage(1); load(); }}>Search</button>
        </div>
        {error && <p className="error">{error}</p>}{notice && <p className="mb-3 text-sm text-green-700" role="status">{notice}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left"><thead className="border-b border-slate-200"><tr>{['Content', 'Type', 'Status', 'Published', 'Updated', 'Actions'].map((title) => <th key={title} className="p-3 text-sm font-semibold text-slate-700">{title}</th>)}</tr></thead>
            <tbody>{items.map((item) => {
              const expired = item.content_type === 'job' && item.application_deadline && item.application_deadline < new Date().toISOString().slice(0, 10);
              return <tr key={item.id} className="border-b border-slate-100 align-top hover:bg-slate-50">
                <td className="p-3"><div className="flex items-center gap-3">{item.cover_image_url ? <img src={item.cover_image_url} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-slate-100" />}<div><p className="font-medium text-slate-900">{item.title}{item.featured && <span className="ml-2 text-xs text-amber-700">Featured</span>}</p><p className="max-w-xs truncate text-sm text-slate-500">{item.summary}</p>{expired && <p className="text-xs font-semibold text-red-600">Expired job</p>}</div></div></td>
                <td className="p-3 text-sm">{labels[item.content_type]}</td><td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass[item.status]}`}>{item.status}</span></td>
                <td className="p-3 text-sm text-slate-600">{dateLabel(item.published_at)}</td><td className="p-3 text-sm text-slate-600">{dateLabel(item.updated_at)}</td>
                <td className="p-3"><div className="flex flex-wrap gap-x-3 gap-y-2 text-sm"><Link className="font-medium text-brand" to={`/content/${item.id}`}>Edit</Link><Link className="font-medium text-slate-700" to={`/content/${item.id}?preview=1`}>Preview</Link><button className="p-0 text-brand" onClick={() => changeStatus(item)}>{item.status === 'published' ? 'Unpublish' : 'Publish'}</button>{item.status !== 'archived' && <button className="p-0 text-slate-600" onClick={() => archive(item)}>Archive</button>}<button className="p-0 text-red-600" onClick={() => remove(item)}>Delete</button></div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {!loading && !items.length && <p className="p-8 text-center text-slate-500">No content matches these filters.</p>}
        {loading && <p className="p-6 text-center text-slate-500">Loading content…</p>}
        {pagination.pages > 1 && <div className="mt-4 flex items-center justify-between"><button className="button-secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><span className="text-sm text-slate-600">Page {pagination.page} of {pagination.pages} · {pagination.total} items</span><button className="button-secondary" disabled={page >= pagination.pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
      </section>
    </>
  );
}
