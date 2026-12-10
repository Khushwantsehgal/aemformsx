import { readBlockConfig } from '../../scripts/aem.js';
import { getAuthorArticles, loadBlogIndex } from '../../scripts/blog-data.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(path, text) {
  const anchor = element('a', text);
  anchor.href = path;
  return anchor;
}

function articleList(articles) {
  const list = element('ul', '', 'author-articles-list');
  articles.forEach((article) => {
    const item = element('li');
    const heading = element('h3');
    heading.append(link(article.path, article.title));
    const date = article.status === 'published' ? article.publishedAt : article.createdAt;
    const formatted = new Intl.DateTimeFormat('en', {
      dateStyle: 'long', timeZone: 'UTC',
    }).format(new Date(date));
    item.append(
      heading,
      element('p', article.description),
      element('p', `${article.category} / ${article.status === 'published' ? 'Published' : 'Draft created'} ${formatted}`, 'author-articles-meta'),
    );
    list.append(item);
  });
  return list;
}

function profile(data, authorId) {
  const { drafts, published } = getAuthorArticles(data, authorId);
  const content = document.createDocumentFragment();
  content.append(element('p', `${published.length} published articles${drafts.length ? ` / ${drafts.length} drafts` : ''}`, 'author-articles-counts'));
  [
    ['Published articles', published, 'No published articles yet.'],
    ['Draft articles', drafts, 'No drafts are listed for this writer.'],
  ].forEach(([title, articles, empty]) => {
    if (title === 'Draft articles' && !articles.length) return;
    content.append(element('h2', `${title} (${articles.length})`));
    content.append(articles.length ? articleList(articles) : element('p', empty, 'author-articles-empty'));
  });
  return content;
}

function directory(data) {
  const list = element('ul', '', 'author-articles-directory');
  data.authors.forEach((author) => {
    const { drafts, published } = getAuthorArticles(data, author.id);
    const item = element('li');
    const portrait = element('img', '', 'author-articles-portrait');
    portrait.src = author.image;
    portrait.alt = author.imageAlt;
    portrait.width = 96;
    portrait.height = 96;
    portrait.loading = 'lazy';
    portrait.decoding = 'async';
    const details = element('div', '', 'author-articles-details');
    const heading = element('h2');
    heading.append(link(author.path, author.name));
    details.append(
      heading,
      element('p', author.designation, 'author-articles-designation'),
      element('p', author.bio),
      element('p', `${published.length} published${drafts.length ? ` / ${drafts.length} drafts` : ''}`, 'author-articles-meta'),
    );
    item.append(portrait, details);
    list.append(item);
  });
  if (!data.authors.length) return element('p', 'No approved writers are listed yet.');
  return list;
}

export default async function decorate(block) {
  const config = readBlockConfig(block);
  block.textContent = 'Loading writer articles...';
  block.setAttribute('aria-busy', 'true');
  try {
    const data = await loadBlogIndex();
    if (config.view !== 'directory' && config.view !== 'profile') {
      throw new Error('The writer block needs a directory or profile view.');
    }
    block.replaceChildren(config.view === 'directory' ? directory(data) : profile(data, config.author));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Writer articles could not be loaded', error);
    block.textContent = 'Writer articles could not be loaded. Reload the page to try again.';
    block.setAttribute('role', 'alert');
  } finally {
    block.removeAttribute('aria-busy');
  }
}
