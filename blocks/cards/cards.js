import { createOptimizedPicture } from '../../scripts/aem.js';
import { getTaggedArticles, loadBlogIndex } from '../../scripts/blog-data.js';

async function addBlogFilters(block, list) {
  const data = await loadBlogIndex();
  const articlesByPath = new Map(data.articles.map((article) => [article.path, article]));
  const entries = [...list.children].map((card) => {
    const headingLink = card.querySelector('h3 a[href]');
    const article = headingLink && articlesByPath.get(new URL(headingLink.href).pathname);
    if (!article) throw new Error('A blog card is missing its article record.');
    return { card, article };
  });
  const visibleData = { ...data, articles: entries.map(({ article }) => article) };
  const toolbar = document.createElement('div');
  toolbar.className = 'cards-filter-toolbar';
  const panel = document.createElement('details');
  panel.className = 'cards-filter-panel';
  const summary = document.createElement('summary');
  const help = document.createElement('div');
  help.className = 'cards-filter-help';
  help.textContent = 'Choose one or more tags. Articles match any selected tag.';
  const fieldset = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'Topics';
  fieldset.append(legend);
  data.tags.forEach((tag) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = tag;
    const count = entries.filter(({ article }) => article.tags.includes(tag)).length;
    label.append(input, document.createTextNode(`${tag} (${count})`));
    fieldset.append(label);
  });
  panel.append(summary, help, fieldset);
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'cards-filter-clear';
  clear.textContent = 'Clear filters';
  const status = document.createElement('div');
  status.className = 'cards-filter-status';
  status.setAttribute('role', 'status');
  const inputs = [...fieldset.querySelectorAll('input')];
  const tagButtons = [];
  const initialTags = new URLSearchParams(window.location.search).getAll('tag');
  getTaggedArticles(visibleData, initialTags);
  inputs.forEach((input) => { input.checked = initialTags.includes(input.value); });
  const update = () => {
    const selected = inputs.filter((input) => input.checked).map((input) => input.value);
    const matches = new Set(getTaggedArticles(visibleData, selected).map((article) => article.id));
    entries.forEach(({ card, article }) => { card.hidden = !matches.has(article.id); });
    clear.disabled = !selected.length;
    summary.textContent = `Filter by tags${selected.length ? ` (${selected.length} selected)` : ''}`;
    status.textContent = `Showing ${matches.size} of ${entries.length} articles.`;
    if (!matches.size) status.textContent += ' No articles match these tags. Clear filters to see all articles.';
    tagButtons.forEach(({ button, tag }) => {
      button.setAttribute('aria-pressed', String(selected.includes(tag)));
    });
    const url = new URL(window.location.href);
    url.searchParams.delete('tag');
    selected.forEach((tag) => url.searchParams.append('tag', tag));
    window.history.replaceState(window.history.state, '', url);
  };
  fieldset.addEventListener('change', update);
  clear.addEventListener('click', () => {
    inputs.forEach((input) => { input.checked = false; });
    update();
    summary.focus();
  });
  entries.forEach(({ card, article }) => {
    const tags = document.createElement('ul');
    tags.className = 'cards-tags';
    tags.setAttribute('aria-label', 'Article tags');
    article.tags.forEach((tag) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cards-tag';
      button.textContent = tag;
      button.setAttribute('aria-label', `Filter articles by ${tag}`);
      button.addEventListener('click', () => {
        const selected = inputs.filter((input) => input.checked);
        const clearSelection = selected.length === 1 && selected[0].value === tag;
        inputs.forEach((input) => { input.checked = !clearSelection && input.value === tag; });
        update();
      });
      tagButtons.push({ button, tag });
      item.append(button);
      tags.append(item);
    });
    const body = card.querySelector('.cards-card-body');
    (body.querySelector('p') || body.querySelector('h3')).after(tags);
  });
  toolbar.append(panel, clear, status);
  block.prepend(toolbar);
  update();
}

export default async function decorate(block) {
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture, img')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });
    ul.append(li);
  });
  ul.querySelectorAll('img').forEach((img) => {
    const picture = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    (img.closest('picture') || img).replaceWith(picture);
  });
  block.replaceChildren(ul);
  if (block.classList.contains('blog')) {
    ul.querySelectorAll('.cards-card-body').forEach((body) => {
      const heading = body.querySelector('h3');
      if (!heading) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cards-summary-toggle';
      button.setAttribute('aria-label', `Show full summary: ${heading.textContent}`);
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(expanded));
        button.setAttribute('aria-label', `${expanded ? 'Hide' : 'Show'} full summary: ${heading.textContent}`);
        body.closest('li').classList.toggle('expanded', expanded);
      });
      body.append(button);
    });
    try {
      await addBlogFilters(block, ul);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Article filters could not be loaded', error);
      [...ul.children].forEach((card) => { card.hidden = false; });
      const message = document.createElement('div');
      message.className = 'cards-filter-error';
      message.setAttribute('role', 'alert');
      message.textContent = 'Article filters could not be loaded. All articles are shown; reload to retry.';
      block.prepend(message);
    }
  }
}
