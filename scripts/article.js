import { getMetadata } from './aem.js';
import { loadBlogIndex } from './blog-data.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(path, text) {
  const anchor = element('a', '', text);
  anchor.href = path;
  return anchor;
}

function shareArticle(title) {
  const container = element('div', 'article-share');
  const button = element('button', 'article-share-button', 'Share');
  button.type = 'button';
  const status = element('span', 'article-share-status');
  status.setAttribute('role', 'status');
  button.addEventListener('click', async () => {
    const url = new URL(window.location.href);
    url.hash = '';
    try {
      if (navigator.share) {
        await navigator.share({ title, url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        status.textContent = 'Article link copied.';
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      // eslint-disable-next-line no-console
      console.error('Article sharing failed', error);
      status.textContent = 'Could not share this article. Copy the address from your browser.';
    }
  });
  container.append(button, status);
  return container;
}

function relatedStories(data, current) {
  const articles = data.articles
    .filter((article) => article.id !== current.id && article.status === 'published')
    .sort((a, b) => (
      b.tags.filter((tag) => current.tags.includes(tag)).length
      - a.tags.filter((tag) => current.tags.includes(tag)).length
    ))
    .slice(0, 5);
  if (!articles.length) return null;
  const region = element('aside', 'article-related');
  region.hidden = true;
  const heading = element('h2', '', 'Related Stories');
  heading.id = 'related-stories';
  region.setAttribute('aria-labelledby', heading.id);
  const list = element('ul', 'article-related-list');
  list.id = 'related-stories-list';
  list.tabIndex = 0;
  list.setAttribute('aria-label', 'Related stories. Scroll for more articles.');
  articles.forEach((article) => {
    const item = element('li');
    const imageLink = link(article.path);
    imageLink.tabIndex = -1;
    imageLink.setAttribute('aria-hidden', 'true');
    const image = element('img');
    image.src = article.image;
    image.alt = '';
    image.width = 640;
    image.height = 412;
    image.loading = 'lazy';
    imageLink.append(image);
    const body = element('div', 'article-related-body');
    const title = element('h3');
    title.append(link(article.path, article.title));
    const author = data.authors.find((writer) => writer.id === article.authorId);
    const meta = element('p', 'article-related-meta');
    const date = element('time', '', new Intl.DateTimeFormat('en', {
      dateStyle: 'medium', timeZone: 'UTC',
    }).format(new Date(article.publishedAt)));
    date.dateTime = article.publishedAt;
    meta.append(date, ' / ', link(author.path, author.name));
    body.append(title, element('p', '', article.description), meta);
    item.append(imageLink, body);
    list.append(item);
  });
  const controls = element('div', 'article-related-controls');
  controls.setAttribute('aria-label', 'Choose a related story');
  articles.forEach((_, index) => {
    const button = element('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Related stories, position ${index + 1} of ${articles.length}`);
    button.setAttribute('aria-controls', list.id);
    button.addEventListener('click', () => {
      list.scrollTo({
        left: ((list.scrollWidth - list.clientWidth) * index) / (articles.length - 1 || 1),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
    controls.append(button);
  });
  const updateControls = () => {
    const max = list.scrollWidth - list.clientWidth;
    const index = max > 0 ? Math.round((list.scrollLeft / max) * (articles.length - 1)) : 0;
    [...controls.children].forEach((button, position) => {
      button.setAttribute('aria-current', String(position === index));
    });
  };
  list.addEventListener('scroll', updateControls, { passive: true });
  window.addEventListener('resize', updateControls);
  updateControls();
  region.append(heading, list, controls);
  return region;
}

export default async function decorateArticle(main) {
  const header = main.querySelector('.section:first-child > .default-content-wrapper');
  const heading = header?.querySelector('h1');
  if (!heading) return;
  try {
    const data = await loadBlogIndex();
    const article = data.articles.find((entry) => entry.id === getMetadata('article-id'));
    if (!article) throw new Error('The article is missing from the blog index.');
    const author = data.authors.find((writer) => writer.id === article.authorId);
    const paragraphs = [...header.querySelectorAll(':scope > p')];
    const byline = paragraphs.find((p) => p.querySelector(`a[href="${author.path}"]`));
    const publication = paragraphs.find((p) => p.textContent.trim().startsWith('Published '));
    const tags = paragraphs.find((p) => p.querySelector('a[href*="?tag="]'));
    const coverImage = paragraphs.find((p) => p !== byline && p.querySelector('img'))?.querySelector('img');
    const cover = coverImage?.closest('p') || coverImage?.closest('picture') || coverImage;
    header.classList.add('article-header');
    paragraphs[0]?.classList.add('article-breadcrumbs');
    const overview = element('div', 'article-overview');
    const metadata = element('div', 'article-metadata');
    if (publication) {
      const date = element('time', '', new Intl.DateTimeFormat('en', {
        dateStyle: 'medium', timeZone: 'UTC',
      }).format(new Date(article.publishedAt || article.createdAt)));
      date.dateTime = article.publishedAt || article.createdAt;
      publication.replaceChildren(date);
      metadata.append(publication);
    }
    const bodyText = [...main.querySelectorAll('.section:not(:first-child)')]
      .map((section) => section.textContent).join(' ');
    const minutes = Math.max(1, Math.ceil(bodyText.trim().split(/\s+/).length / 200));
    metadata.append(element('p', '', `${minutes} min${minutes === 1 ? '' : 's'} read`));
    overview.append(metadata, element('p', 'article-description', article.description));
    const authorRow = element('div', 'article-author-row');
    const profile = element('div', 'article-author');
    const portrait = byline?.querySelector('img') || element('img');
    portrait.src = author.image;
    portrait.alt = author.imageAlt;
    portrait.width = 40;
    portrait.height = 40;
    const portraitContent = portrait.closest('picture') || portrait;
    profile.append(portraitContent);
    const details = element('div');
    if (byline) {
      byline.classList.remove('article-byline');
      details.append(byline);
    } else details.append(link(author.path, author.name));
    if (author.designation !== 'Designation pending') {
      details.append(element('p', 'article-author-designation', author.designation));
    }
    profile.append(details);
    authorRow.append(profile, shareArticle(heading.textContent));
    heading.after(overview, authorRow);
    if (cover) {
      cover.classList.add('article-cover');
      authorRow.after(cover);
      coverImage.loading = 'eager';
      coverImage.setAttribute('fetchpriority', 'high');
    }
    if (tags) {
      tags.classList.add('article-tags');
      const lastWrapper = [...main.querySelectorAll('.section > .default-content-wrapper')].pop();
      lastWrapper.append(tags);
    }
    const related = relatedStories(data, article);
    if (related) main.append(related);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Article details could not be loaded', error);
    const message = element('p', 'article-error', 'Additional article details could not be loaded. Reload to try again.');
    message.setAttribute('role', 'alert');
    header.append(message);
  }
}
