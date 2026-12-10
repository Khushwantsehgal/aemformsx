import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const root = new URL('../', import.meta.url);
// Load browser ESM without changing the project's CommonJS tooling configuration.
const source = await readFile(new URL('scripts/blog-data.js', root), 'utf8');
const {
  getAuthorArticles, getTaggedArticles, validateBlogIndex,
} = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const original = JSON.parse(await readFile(new URL('scripts/blog-index.json', root), 'utf8'));

test('writer listings isolate authors and separate real published work from drafts', () => {
  const data = structuredClone(original);
  data.articles.forEach((article) => { article.status = 'draft'; });
  const writer = {
    id: 'fixture-writer',
    name: 'Synthetic fixture writer',
    bio: 'A test fixture, not a real writer.',
    path: '/authors/fixture-writer',
    designation: 'Test fixture',
    image: '/content/images/writer-placeholder.svg',
    imageAlt: 'Test fixture portrait placeholder',
  };
  data.authors.push(writer);
  const [article] = data.articles;
  const previousAuthor = article.authorId;
  const previousCount = data.articles.filter((entry) => entry.authorId === previousAuthor).length;
  article.authorId = writer.id;
  article.status = 'published';
  article.publishedAt = '2026-12-09';
  const valid = validateBlogIndex(data);
  const existing = getAuthorArticles(valid, previousAuthor);
  const other = getAuthorArticles(valid, writer.id);
  assert.equal(existing.drafts.length, previousCount - 1);
  assert.equal(existing.published.length, 0);
  assert.deepEqual(other.drafts, []);
  assert.deepEqual(other.published.map((entry) => entry.id), [article.id]);
  assert.throws(() => getAuthorArticles(valid, 'missing-writer'), /not in the blog index/);
});

test('publication dates are required without inventing review approvals', () => {
  const data = structuredClone(original);
  data.articles[0].status = 'published';
  delete data.articles[0].publishedAt;
  assert.throws(() => validateBlogIndex(data), /valid publication date/);
  data.articles[0].publishedAt = '2026-02-30';
  assert.throws(() => validateBlogIndex(data), /valid publication date/);
  data.articles[0].publishedAt = '2026-12-09';
  assert.equal(validateBlogIndex(data), data);
  assert.equal(data.articles[0].reviews, undefined);
});

test('invalid article records fail explicitly', () => {
  const data = structuredClone(original);
  data.articles[0].status = 'draft';
  data.articles[0].authorId = 'unknown-writer';
  assert.throws(() => validateBlogIndex(data), /invalid article/);
  data.articles[0].authorId = original.articles[0].authorId;
  data.articles[0].createdAt = '2026-02-30';
  assert.throws(() => validateBlogIndex(data), /invalid article/);
  assert.throws(() => validateBlogIndex({
    tags: original.tags,
    authors: original.authors,
    articles: [original.articles[0], original.articles[0]],
  }), /invalid article/);
});

test('tag filters match any selected topic without duplicating articles', () => {
  const data = {
    tags: ['Forms', 'Coworker', 'Communications', 'APIs'],
    articles: [
      { id: 'one', tags: ['Forms', 'Coworker'] },
      { id: 'two', tags: ['Communications', 'Coworker'] },
      { id: 'three', tags: ['Forms'] },
    ],
  };
  const ids = (tags) => getTaggedArticles(data, tags).map((article) => article.id);
  assert.deepEqual(ids([]), ['one', 'two', 'three']);
  assert.deepEqual(ids(['Communications']), ['two']);
  assert.deepEqual(ids(['Forms', 'Coworker']), ['one', 'two', 'three']);
  assert.deepEqual(ids(['Forms', 'Forms']), ['one', 'three']);
  assert.deepEqual(ids(['APIs']), []);
  assert.throws(() => ids(['unknown']), /unknown tag/);
});

test('unknown, duplicate and missing article tags fail explicitly', () => {
  [['Unknown'], [], ['Adaptive Forms', 'Adaptive Forms'], undefined].forEach((tags) => {
    const data = structuredClone(original);
    data.articles[0].tags = tags;
    assert.throws(() => validateBlogIndex(data), /invalid tags for article/);
  });
  const data = structuredClone(original);
  data.tags.push(data.tags[0]);
  assert.throws(() => validateBlogIndex(data), /invalid or duplicate tag/);
});

test('writer portraits and designations must be explicitly configured', () => {
  [{ designation: '' }, { image: '' }, { imageAlt: '' }].forEach((invalid) => {
    const data = structuredClone(original);
    Object.assign(data.authors[0], invalid);
    assert.throws(() => validateBlogIndex(data), /invalid or duplicate writer/);
  });
});

test('the registry agrees with authored pages, bylines, visibility and homepage links', async () => {
  const data = validateBlogIndex(original);
  const homepage = await readFile(new URL('content/index.html', root), 'utf8');
  assert.match(homepage, /<meta name="template" content="forms-blog">/, 'homepage retains the template that loads its blog styling');
  assert.doesNotMatch(homepage, /Local draft|Draft \/|local drafts/);
  await Promise.all(data.articles.map(async (article) => {
    const html = await readFile(new URL(`content${article.path}.html`, root), 'utf8');
    assert.doesNotMatch(html, /<table\b/i, `${article.id}: use EDS table block authoring`);
    const author = data.authors.find((writer) => writer.id === article.authorId);
    Object.entries({
      'article-id': article.id,
      'article-status': article.status,
      'article-version': String(article.version),
      'article-published-at': article.publishedAt,
      'article-tags': article.tags.join(', '),
      'author-id': author.id,
      author: author.name,
      robots: 'index,follow',
    }).forEach(([name, content]) => {
      assert.match(html, new RegExp(`<meta name="${name}" content="${content}">`), `${article.id}: ${name}`);
    });
    assert.ok(html.includes(`href="${author.path}"`), `${article.id}: writer link`);
    const [, byline] = html.match(/<p class="article-byline">([\s\S]*?)<\/p>/);
    assert.ok(byline.includes(`src="${author.image}"`), `${article.id}: authored writer portrait`);
    assert.ok(byline.includes(`alt="${author.imageAlt}"`), `${article.id}: writer portrait description`);
    const [, tags] = html.match(/<p><strong>Tags:<\/strong> ([\s\S]*?)<\/p>/);
    assert.equal(
      tags.replace(/<[^>]+>/g, ''),
      article.tags.join(', '),
      `${article.id}: visible tags agree with registry`,
    );
    article.tags.forEach((tag) => {
      assert.ok(tags.includes(`href="/?tag=${encodeURIComponent(tag)}#latest-blogs"`), `${article.id}: linked topic ${tag}`);
    });
    assert.ok(html.includes(`<time datetime="${article.publishedAt}">`), `${article.id}: publication date`);
    assert.doesNotMatch(html, /<strong>Draft|Technical verification|Publication must wait|related drafts/);
    assert.ok(homepage.includes(`href="${article.path}"`), `${article.id}: homepage link`);
    assert.ok(
      homepage.includes(`<a href="${article.path}"><picture>`),
      `${article.id}: linked cover image`,
    );
    const [, landingImage] = homepage.match(new RegExp(
      `<a href="${article.path}"><picture><img src="([^"]+)"`,
    ));
    const [, articleImage, articleImageAlt] = html.match(
      /<picture><img src="([^"]+)" alt="([^"]+)"/,
    );
    assert.equal(articleImage, landingImage, `${article.id}: detail and landing covers agree`);
    assert.equal(articleImage, article.image, `${article.id}: cover agrees with registry`);
    assert.equal(articleImageAlt, article.imageAlt, `${article.id}: cover description`);
    const [, card] = homepage.match(new RegExp(`<div><h3><a href="${article.path}">([\\s\\S]*?)</div>`));
    assert.ok(
      card.includes(`<a href="${author.path}">${author.name}</a>`),
      `${article.id}: homepage writer agrees with registry`,
    );
    await readFile(new URL(article.image.slice(1), root), 'utf8');
  }));
  await Promise.all(data.authors.map(async (author) => {
    const profile = await readFile(new URL(`content${author.path}.html`, root), 'utf8');
    assert.ok(profile.includes(`<div>${author.id}</div>`), `${author.id}: profile configuration`);
    assert.ok(profile.includes(`<p>${author.designation}</p>`), `${author.id}: designation`);
    assert.ok(profile.includes(`src="${author.image}"`), `${author.id}: portrait`);
    assert.ok(profile.includes(`alt="${author.imageAlt}"`), `${author.id}: portrait description`);
    assert.doesNotMatch(profile, /Drafts awaiting review|Draft and published articles/);
    await readFile(new URL(author.image.slice(1), root));
  }));
});

test('the authored custom-function example satisfies its documented boundary cases', async () => {
  const html = await readFile(new URL('content/blog/custom-function-contracts.html', root), 'utf8');
  const [, encoded] = html.match(/<code class="language-javascript">([\s\S]*?)<\/code>/);
  const code = encoded.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
  const normalize = runInNewContext(`${code}\nnormalizeLoanReference`, {}, { timeout: 1000 });
  const cases = [
    [[' 00ab ', ' nw '], 'NW-00AB'],
    [['a1'], 'A1'],
    [['a1', null], 'A1'],
    [['a1', '   '], 'A1'],
    [['123456789012', 'ABCD'], 'ABCD-123456789012'],
    [['1234567890123'], ''],
    [['a1', 'ABCDE'], ''],
    [['a b', 'NW'], ''],
    [['a\nb'], ''],
    [['ß', 'NW'], ''],
    [['a1', 'ß'], ''],
    [['\u00a0a1\u00a0'], 'A1'],
    [[''], ''],
    [['   '], ''],
    [[null], ''],
    [[undefined], ''],
    [[123, 'NW'], ''],
    [[true], ''],
    [[{}], ''],
    [[['a1']], ''],
    [['a1', 123], ''],
    [['a1', 'A-B'], ''],
    [['a-1', 'NW'], ''],
  ];
  cases.forEach(([args, expected]) => {
    assert.equal(normalize(...args), expected, JSON.stringify(args));
  });
});
