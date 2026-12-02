const { z } = require('zod');

function protocolOf(value) { try { return new URL(value).protocol; } catch { return ''; } }
function isPlayListing(value) { try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'play.google.com' && url.pathname === '/store/apps/details' && url.searchParams.has('id'); } catch { return false; } }
const httpUrl = z.string().url().max(2048).refine((value) => ['https:', 'http:'].includes(protocolOf(value)), 'Enter a valid HTTP(S) URL.');
const secureUrl = z.string().url().max(2048).refine((value) => protocolOf(value) === 'https:', 'Enter an HTTPS URL.');
const list = z.array(z.string().trim().min(1).max(500)).max(40).default([]);
const optionalText = (max = 2000) => z.string().trim().max(max).optional().default('');

const detailsByType = {
  job: z.object({
    employer_name: z.string().trim().min(1).max(180),
    location: z.string().trim().min(1).max(180),
    application_url: httpUrl,
    employment_type: z.enum(['full-time', 'part-time', 'contract', 'internship', 'remote']).or(z.literal('')).optional().default(''),
    salary_information: optionalText(300),
    required_qualifications: optionalText(3000),
    required_skills: list,
    contact_information: optionalText(500),
    source_url: httpUrl.optional().or(z.literal('')),
  }),
  review: z.object({
    app_name: z.string().trim().min(1).max(180),
    app_description: z.string().trim().min(1).max(3000),
    google_play_url: secureUrl.refine(isPlayListing, 'Use the official Google Play listing URL.'),
    developer_name: optionalText(180),
    app_category: optionalText(120),
    editorial_rating: z.coerce.number().min(0).max(5).nullable().optional(),
    key_features: list,
    advantages: list,
    disadvantages: list,
    related_images: z.array(secureUrl).max(10).default([]),
  }),
  tip: z.object({
    platform: z.enum(['Android', 'Samsung', 'General technology', 'Other']).default('Android'),
    tags: list,
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
    steps: list,
    related_images: z.array(secureUrl).max(10).default([]),
    source_url: httpUrl.optional().or(z.literal('')),
  }),
};

const contentInput = z.object({
  content_type: z.enum(['job', 'review', 'tip']),
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  summary: z.string().trim().min(1).max(500),
  body: z.string().trim().min(1).max(30000),
  cover_image_url: secureUrl.nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  featured: z.boolean().default(false),
  published_at: z.string().datetime().nullable().optional(),
  application_deadline: z.string().date().nullable().optional(),
  details: z.record(z.string(), z.unknown()),
}).superRefine((value, context) => {
  const result = detailsByType[value.content_type].safeParse(value.details);
  if (!result.success) {
    for (const issue of result.error.issues) context.addIssue({ ...issue, path: ['details', ...issue.path] });
  }
  if (value.content_type !== 'job' && value.application_deadline) {
    context.addIssue({ code: 'custom', path: ['application_deadline'], message: 'Only jobs can have an application deadline.' });
  }
}).transform((value) => ({ ...value, details: detailsByType[value.content_type].parse(value.details) }));

const contentListQuery = z.object({
  type: z.enum(['job', 'review', 'tip']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  expired: z.enum(['true', 'false']).optional(),
});
const contentDetailQuery = z.object({ expired: z.enum(['true', 'false']).optional() });

module.exports = { contentInput, contentDetailQuery, contentListQuery };
