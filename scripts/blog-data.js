function isDate(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

export function validateBlogIndex(data) {
  if (!data || !Array.isArray(data.authors) || !Array.isArray(data.articles)
    || !Array.isArray(data.tags)) {
    throw new Error('The blog index must contain authors, articles and tags.');
  }
  const tags = new Set(data.tags);
  if (tags.size !== data.tags.length
    || data.tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag !== tag.trim())) {
    throw new Error('The blog index contains an invalid or duplicate tag.');
  }
  const authorIds = new Set();
  data.authors.forEach((author) => {
    if (!author.id || !author.name || !author.bio
      || typeof author.designation !== 'string' || !author.designation.trim()
      || typeof author.image !== 'string' || !author.image.startsWith('/content/images/')
      || typeof author.imageAlt !== 'string' || !author.imageAlt.trim()
      || author.path !== `/authors/${author.id}` || authorIds.has(author.id)) {
      throw new Error('The blog index contains an invalid or duplicate writer.');
    }
    authorIds.add(author.id);
  });
  const articleIds = new Set();
  data.articles.forEach((article) => {
    if (!article.id || !article.title || !article.description
      || article.path !== `/blog/${article.id}` || articleIds.has(article.id)
      || !authorIds.has(article.authorId) || !isDate(article.createdAt)
      || !Number.isInteger(article.version) || article.version < 1
      || !['draft', 'published'].includes(article.status)) {
      throw new Error(`The blog index contains an invalid article: ${article.id || '(missing ID)'}.`);
    }
    if (!Array.isArray(article.tags) || !article.tags.length
      || new Set(article.tags).size !== article.tags.length
      || article.tags.some((tag) => !tags.has(tag))) {
      throw new Error(`The blog index contains invalid tags for article ${article.id}.`);
    }
    if (article.status === 'published'
      && (!isDate(article.publishedAt)
        || ['author', 'technical', 'editorial'].some((review) => article.reviews?.[review] !== 'approved'))) {
      throw new Error(`Published article ${article.id} needs a publication date and all three approvals.`);
    }
    articleIds.add(article.id);
  });
  return data;
}

export async function loadBlogIndex() {
  const response = await fetch(`${window.hlx.codeBasePath}/scripts/blog-index.json`);
  if (!response.ok) throw new Error(`Unable to load the blog index (${response.status}).`);
  return validateBlogIndex(await response.json());
}

export function getTaggedArticles(data, selectedTags) {
  if (!Array.isArray(selectedTags) || selectedTags.some((tag) => !data.tags.includes(tag))) {
    throw new Error('Article filters contain an unknown tag.');
  }
  return data.articles.filter((article) => !selectedTags.length
    || selectedTags.some((tag) => article.tags.includes(tag)));
}

export function getAuthorArticles(data, authorId) {
  const author = data.authors.find((writer) => writer.id === authorId);
  if (!author) throw new Error(`Writer ${authorId} is not in the blog index.`);
  const articles = data.articles.filter((article) => article.authorId === authorId);
  return {
    author,
    drafts: articles.filter((article) => article.status === 'draft'),
    published: articles.filter((article) => article.status === 'published')
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  };
}
