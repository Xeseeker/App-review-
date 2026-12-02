const test = require("node:test");
const assert = require("node:assert/strict");
const { adminListQuery, appInput, searchCode } = require("../src/schemas/appSchemas");
const { contentInput } = require("../src/schemas/contentSchemas");
const { normalizeApp } = require("../src/utils/appNormalizer");

const validApp = {
  name: "Example App",
  search_code: "game-25",
  description: "A valid description.",
  play_store_url:
    "https://play.google.com/store/apps/details?id=com.example.app",
};

test("normalizes valid search codes", () => {
  assert.equal(searchCode.parse(" game-25 "), "GAME-25");
});

test("defaults new apps to published state", () => {
  assert.equal(
    normalizeApp({ ...validApp, status: undefined }).status,
    "published",
  );
  assert.equal(normalizeApp({ ...validApp, status: "draft" }).status, "draft");
});

test("rejects unsupported outbound URLs", () => {
  assert.equal(
    appInput.safeParse({
      ...validApp,
      play_store_url: "https://google.example.com/store/apps/details?id=x",
    }).success,
    false,
  );
});

test("bounds administrator app pagination", () => {
  assert.deepEqual(adminListQuery.parse({}), { page: 1, limit: 20 });
  assert.equal(adminListQuery.safeParse({ page: 1, limit: 51 }).success, false);
});

test("validates editorial job content and an optional deadline", () => {
  const result = contentInput.safeParse({
    content_type: "job",
    title: "Test role",
    slug: "test-role",
    summary: "Test summary",
    body: "Test description",
    status: "draft",
    featured: false,
    details: { employer_name: "Test employer", location: "Test location", application_url: "https://jobs.example.test/apply" },
  });
  assert.equal(result.success, true);
});

test("rejects a non-Google Play URL for editorial reviews", () => {
  const result = contentInput.safeParse({
    content_type: "review",
    title: "Test review",
    slug: "test-review",
    summary: "Test summary",
    body: "Test review body",
    status: "draft",
    featured: false,
    details: { app_name: "Test app", app_description: "Test description", google_play_url: "not a URL" },
  });
  assert.equal(result.success, false);
});
