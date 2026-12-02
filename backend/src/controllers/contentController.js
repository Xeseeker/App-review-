const { supabase } = require('../config/supabase');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const columns = 'id,content_type,title,slug,summary,body,cover_image_url,details,status,featured,application_deadline,published_at,created_by,created_at,updated_at';

function escapeSearch(value) { return value.replace(/[%_,]/g, '\\$&'); }

function savePayload(input, userId) {
  const payload = { ...input, application_deadline: input.content_type === 'job' ? input.application_deadline || null : null };
  if (input.status === 'published') payload.published_at = input.published_at || new Date().toISOString();
  else payload.published_at = null;
  if (userId) payload.created_by = userId;
  return payload;
}

function applyListFilters(query, params, admin) {
  if (params.type) query = query.eq('content_type', params.type);
  if (admin && params.status) query = query.eq('status', params.status);
  if (params.search) query = query.or(`title.ilike.%${escapeSearch(params.search)}%,summary.ilike.%${escapeSearch(params.search)}%`);
  if (!admin) {
    query = query.eq('status', 'published');
    if (params.expired === 'true') query = query.eq('content_type', 'job').not('application_deadline', 'is', null).lt('application_deadline', new Date().toISOString().slice(0, 10));
    else if (params.type === 'job' || !params.type) query = query.or(`content_type.neq.job,application_deadline.is.null,application_deadline.gte.${new Date().toISOString().slice(0, 10)}`);
  }
  return query;
}

const listPublicContent = asyncHandler(async (request, response) => {
  const { page, limit, sort } = request.query;
  const from = (page - 1) * limit;
  const query = applyListFilters(supabase.from('content_items').select(columns, { count: 'exact' }), request.query, false)
    .order('featured', { ascending: false }).order('published_at', { ascending: sort === 'oldest', nullsFirst: false }).range(from, from + limit - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  response.json({ data, pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) } });
});

const getPublicContent = asyncHandler(async (request, response) => {
  let query = supabase.from('content_items').select(columns).eq('id', request.params.id).eq('status', 'published');
  if (request.query.expired === 'true') query = query.eq('content_type', 'job').not('application_deadline', 'is', null).lt('application_deadline', new Date().toISOString().slice(0, 10));
  else query = query.or(`content_type.neq.job,application_deadline.is.null,application_deadline.gte.${new Date().toISOString().slice(0, 10)}`);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'Published content not found.');
  response.json({ data });
});

const listAdminContent = asyncHandler(async (request, response) => {
  const { page, limit, sort } = request.query;
  const from = (page - 1) * limit;
  const query = applyListFilters(supabase.from('content_items').select(columns, { count: 'exact' }), request.query, true)
    .order('created_at', { ascending: sort === 'oldest' }).range(from, from + limit - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  response.json({ data, pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) } });
});

const getAdminContent = asyncHandler(async (request, response) => {
  const { data, error } = await supabase.from('content_items').select(columns).eq('id', request.params.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'Content not found.');
  response.json({ data });
});

const createContent = asyncHandler(async (request, response) => {
  const { data, error } = await supabase.from('content_items').insert(savePayload(request.body, request.user.id)).select(columns).single();
  if (error) throw error;
  response.status(201).json({ data });
});

const updateContent = asyncHandler(async (request, response) => {
  const existing = await supabase.from('content_items').select('published_at').eq('id', request.params.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data) throw new AppError(404, 'Content not found.');
  const payload = savePayload(request.body);
  if (request.body.status === 'published' && !request.body.published_at && existing.data.published_at) payload.published_at = existing.data.published_at;
  const { data, error } = await supabase.from('content_items').update(payload).eq('id', request.params.id).select(columns).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'Content not found.');
  response.json({ data });
});

const updateContentStatus = asyncHandler(async (request, response) => {
  const { data: current, error: findError } = await supabase.from('content_items').select('published_at').eq('id', request.params.id).maybeSingle();
  if (findError) throw findError;
  if (!current) throw new AppError(404, 'Content not found.');
  const status = request.body.status;
  const { data, error } = await supabase.from('content_items').update({ status, published_at: status === 'published' ? (current.published_at || new Date().toISOString()) : null }).eq('id', request.params.id).select(columns).single();
  if (error) throw error;
  response.json({ data });
});

const deleteContent = asyncHandler(async (request, response) => {
  const { data: item, error: findError } = await supabase.from('content_items').select('cover_image_url').eq('id', request.params.id).maybeSingle();
  if (findError) throw findError;
  if (!item) throw new AppError(404, 'Content not found.');
  const { data, error } = await supabase.from('content_items').delete().eq('id', request.params.id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'Content not found.');
  if (item.cover_image_url) {
    const objectPath = item.cover_image_url.split('/storage/v1/object/public/app-posters/')[1];
    if (objectPath) await supabase.storage.from('app-posters').remove([objectPath]);
  }
  response.status(204).send();
});

const uploadCover = asyncHandler(async (request, response) => {
  const { data: item, error: lookupError } = await supabase.from('content_items').select('cover_image_url').eq('id', request.params.id).maybeSingle();
  if (lookupError) throw lookupError;
  if (!item) throw new AppError(404, 'Content not found.');
  const extension = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[request.file.mimetype];
  const objectPath = `content/${request.params.id}/${require('crypto').randomUUID()}${extension}`;
  const { error: uploadError } = await supabase.storage.from('app-posters').upload(objectPath, request.file.buffer, { contentType: request.file.mimetype, upsert: false });
  if (uploadError) throw uploadError;
  const { data: publicUrl } = supabase.storage.from('app-posters').getPublicUrl(objectPath);
  const { data, error } = await supabase.from('content_items').update({ cover_image_url: publicUrl.publicUrl }).eq('id', request.params.id).select(columns).single();
  if (error) {
    await supabase.storage.from('app-posters').remove([objectPath]);
    throw error;
  }
  if (item.cover_image_url) {
    const oldPath = item.cover_image_url.split('/storage/v1/object/public/app-posters/')[1];
    if (oldPath) await supabase.storage.from('app-posters').remove([oldPath]);
  }
  response.json({ data });
});

module.exports = { listPublicContent, getPublicContent, listAdminContent, getAdminContent, createContent, updateContent, updateContentStatus, deleteContent, uploadCover };
