// Achivex Search's own index, ranking, snippets and SEO audit, from server.js and lib/text.js
// (github.com/muhammadabuzarqureshi/achivex-search-engine, commit 7c1a4fa), moved into the browser.
// The logic is unchanged. Two things differ: pages are read with the browser's DOMParser instead
// of Cheerio, and robots.txt is read by the small parser below instead of the robots-parser package.

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'arent', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'cant', 'cannot', 'could',
  'couldnt', 'did', 'didnt', 'do', 'does', 'doesnt', 'doing', 'dont', 'down', 'during', 'each', 'few', 'for',
  'from', 'further', 'had', 'hadnt', 'has', 'hasnt', 'have', 'havent', 'having', 'he', 'hed', 'hell', 'hes',
  'her', 'here', 'heres', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'hows', 'i', 'id', 'ill', 'im',
  'ive', 'if', 'in', 'into', 'is', 'isnt', 'it', 'its', 'itself', 'lets', 'me', 'more', 'most', 'mustnt', 'my',
  'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 'same', 'shant', 'she', 'shed', 'shell', 'shes', 'should', 'shouldnt',
  'so', 'some', 'such', 'than', 'that', 'thats', 'the', 'their', 'theirs', 'them', 'themselves', 'then',
  'there', 'theres', 'these', 'they', 'theyd', 'theyll', 'theyre', 'theyve', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasnt', 'we', 'wed', 'well', 'were', 'weve', 'werent',
  'what', 'whats', 'when', 'whens', 'where', 'wheres', 'which', 'while', 'who', 'whos', 'whom', 'why', 'whys',
  'with', 'wont', 'would', 'wouldnt', 'you', 'youd', 'youll', 'youre', 'youve', 'your', 'yours', 'yourself', 'yourselves'
]);

// --- lib/text.js ---
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function highlight(text, tokens) {
  if (tokens.length === 0) return escapeHtml(text);
  const pattern = tokens.map(token => token.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|');
  return String(text)
    .split(new RegExp(`\\b(${pattern})\\b`, 'gi'))
    .map((part, i) => (i % 2 ? `<mark class="highlight">${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join('');
}

// --- server.js: text, index and ranking ---
export function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

export class SearchIndex {
  constructor(documents = []) {
    this.documents = documents;
    this.build();
  }

  add(doc) {
    const i = this.documents.findIndex(d => d.url === doc.url);
    if (i >= 0) this.documents[i] = { ...doc, id: this.documents[i].id }; else this.documents.push(doc);
    this.build();
  }

  build() {
    const invertedIndex = Object.create(null);
    this.documents.forEach(doc => {
      const termCounts = Object.create(null);
      // Weight terms: title counts 5x, description 2x, content 1x
      tokenize(doc.title).forEach(token => { termCounts[token] = (termCounts[token] || 0) + 5; });
      tokenize(doc.description).forEach(token => { termCounts[token] = (termCounts[token] || 0) + 2; });
      tokenize(doc.content).forEach(token => { termCounts[token] = (termCounts[token] || 0) + 1; });
      Object.keys(termCounts).forEach(token => {
        if (!invertedIndex[token]) invertedIndex[token] = [];
        invertedIndex[token].push({ docId: doc.id, count: termCounts[token] });
      });
    });
    this.invertedIndex = invertedIndex;
  }

  // TF-IDF-style scoring, with prefix matches. `explain` also returns which terms counted.
  search(query) {
    const documents = this.documents, invertedIndex = this.invertedIndex;
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) {
      return { results: documents.map(d => ({ doc: d, score: 0 })), terms: [] };
    }
    const scores = Object.create(null);
    const totalDocs = documents.length;
    const terms = [];
    queryTokens.forEach(token => {
      const matchedTerms = Object.keys(invertedIndex).filter(term => term.startsWith(token) || token.startsWith(term));
      matchedTerms.forEach(term => {
        const postings = invertedIndex[term];
        const idf = Math.log(1 + totalDocs / postings.length);
        terms.push({ term, query: token, docs: postings.length, idf });
        postings.forEach(posting => {
          scores[posting.docId] = (scores[posting.docId] || 0) + posting.count * idf;
        });
      });
    });
    const results = Object.keys(scores).map(docId => ({ doc: documents.find(d => d.id === docId), score: scores[docId] }));
    // Fallback: substring matching when no term matched
    if (results.length === 0) {
      documents.forEach(doc => {
        const q = query.toLowerCase();
        let matchCount = 0;
        if (doc.title.toLowerCase().includes(q)) matchCount += 10;
        if (doc.description.toLowerCase().includes(q)) matchCount += 5;
        if (doc.content.toLowerCase().includes(q)) matchCount += 2;
        if (matchCount > 0) results.push({ doc, score: matchCount });
      });
    }
    return { results: results.sort((a, b) => b.score - a.score), terms };
  }

  // The result is safe HTML: page text is escaped.
  snippet(content, query) {
    const queryTokens = tokenize(query);
    if (!content) return '';
    if (queryTokens.length === 0) return escapeHtml(content.substring(0, 160)) + '...';
    const contentLower = content.toLowerCase();
    let bestIndex = 0;
    let maxMatches = 0;
    for (let i = 0; i < content.length - 150; i += 10) {
      const windowText = contentLower.substring(i, i + 150);
      let matches = 0;
      queryTokens.forEach(token => { if (windowText.includes(token)) matches++; });
      if (matches > maxMatches) { maxMatches = matches; bestIndex = i; }
    }
    let snippet = content.substring(bestIndex, bestIndex + 170);
    if (bestIndex > 0) snippet = '...' + snippet;
    if (bestIndex + 170 < content.length) snippet = snippet + '...';
    return highlight(snippet, queryTokens);
  }

  suggestions(text) {
    const q = String(text).slice(0, 100).toLowerCase().trim();
    if (q.length < 2) return [];
    const suggestions = new Set();
    this.documents.forEach(doc => {
      if (doc.title.toLowerCase().includes(q)) {
        const idx = doc.title.toLowerCase().indexOf(q);
        const endIdx = doc.title.indexOf(' ', idx + 20);
        const phrase = doc.title.substring(idx, endIdx > 0 ? endIdx : idx + 25).trim();
        suggestions.add(phrase.toLowerCase().replace(/[^\w\s]/g, ''));
      }
    });
    Object.keys(this.invertedIndex).forEach(term => {
      if (term.startsWith(q) && suggestions.size < 8) suggestions.add(term);
    });
    return Array.from(suggestions).slice(0, 6);
  }

  get termCount() { return Object.keys(this.invertedIndex).length; }
}

// --- server.js: the /api/crawl handler, from parsing to the SEO report ---
export function crawlPage(html, url, category = 'web', parse = (h) => new DOMParser().parseFromString(h, 'text/html')) {
  const parsedUrl = new URL(url);
  const raw = parse(html);
  const dom = parse(html);
  const all = (sel) => Array.from(dom.querySelectorAll(sel));
  const attr = (sel, name) => dom.querySelector(sel)?.getAttribute(name) ?? undefined;
  const text = (el) => (el?.textContent ?? '');

  // Remove script, style, and iframe tags to avoid noise
  all('script, style, iframe, noscript').forEach(el => el.remove());

  let title = all('title').map(text).join('').trim() ||
    attr('meta[property="og:title"]', 'content') ||
    text(dom.querySelector('h1')).trim() ||
    parsedUrl.hostname;

  let description = attr('meta[name="description"]', 'content') ||
    attr('meta[property="og:description"]', 'content') ||
    text(dom.querySelector('p')).trim().substring(0, 160) ||
    'No description available.';
  if (description.length > 250) description = description.substring(0, 250) + '...';

  const contentChunks = [];
  all('h1, h2, h3, p, li').forEach(element => {
    const txt = text(element).trim();
    if (txt.length > 10) contentChunks.push(txt);
  });
  const content = contentChunks.join(' ').substring(0, 10000);

  const imageUrls = [];
  all('img').forEach(element => {
    const src = element.getAttribute('src');
    if (src && imageUrls.length < 8) {
      try {
        const absoluteUrl = new URL(src, url).href;
        if (absoluteUrl.match(/\.(jpeg|jpg|gif|png|webp|svg)/i) || src.startsWith('data:image')) imageUrls.push(absoluteUrl);
      } catch (err) { /* ignore invalid URLs */ }
    }
  });

  const doc = { id: `crawl-${crypto.randomUUID()}`, url, title, description, content, category, images: imageUrls, crawledAt: new Date().toISOString() };

  // ---------------- COMPREHENSIVE SEO AUDIT ----------------
  const totalImages = all('img').length;
  let missingAlts = 0;
  all('img').forEach(el => { if (el.getAttribute('alt') === null) missingAlts++; });

  const headings = {};
  ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].forEach(tag => { const count = all(tag).length; if (count > 0) headings[tag] = count; });
  const hasH1 = (headings.h1 || 0) > 0;
  const multipleH1 = (headings.h1 || 0) > 1;

  const keywords = attr('meta[name="keywords"]', 'content') || 'None';
  const canonical = attr('link[rel="canonical"]', 'href') || 'Not set';
  const robotsMeta = attr('meta[name="robots"]', 'content') || 'Not set';
  const viewportMeta = attr('meta[name="viewport"]', 'content') || 'Not set';
  const charset = attr('meta[charset]', 'charset') || (attr('meta[http-equiv="Content-Type"]', 'content') ? 'Declared via http-equiv' : 'Not declared');

  const ogTags = {};
  all('meta[property^="og:"]').forEach(el => { ogTags[el.getAttribute('property')] = el.getAttribute('content') || ''; });
  const hasOG = Object.keys(ogTags).length > 0;
  const hasTwitterCard = all('meta[name^="twitter:"]').length > 0;

  const jsonLdBlocks = [];
  raw.querySelectorAll('script[type="application/ld+json"]').forEach(el => {
    try {
      const parsed = JSON.parse(el.textContent);
      (Array.isArray(parsed) ? parsed : parsed['@graph'] || [parsed]).forEach(item => jsonLdBlocks.push(String(item['@type'] || 'Unknown')));
    } catch (_e) { /* skip malformed */ }
  });

  let internalLinks = 0, externalLinks = 0, nofollowLinks = 0;
  all('a[href]').forEach(el => {
    const href = el.getAttribute('href') || '';
    const rel = el.getAttribute('rel') || '';
    if (rel.includes('nofollow')) nofollowLinks++;
    try {
      const linkUrl = new URL(href, url);
      if (linkUrl.hostname === parsedUrl.hostname) internalLinks++; else externalLinks++;
    } catch (_e) { internalLinks++; }
  });

  const stopwords = new Set(['the','a','an','is','are','was','were','be','been','being','and','or','but','in','on','at','to','for','of','with','by','from','as','this','that','it','its','not','no','so','if','do','has','had','have','can','will','would','should','could','all','each','every','both','few','more','most','some','any','other','than','then','also','just','about','over','into','out','up','very','only','even','back','our','your','my','his','her','their','we','you','he','she','they','i','me','us','him','them','what','which','who','how','when','where','why','much','many','these','those']);
  const wordFreq = Object.create(null);
  content.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).forEach(w => {
    if (w.length > 3 && !stopwords.has(w)) wordFreq[w] = (wordFreq[w] || 0) + 1;
  });
  const topKeywords = Object.entries(wordFreq).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([word, count]) => ({ word, count }));

  const titleLength = title.length;
  const titleLengthOk = titleLength >= 30 && titleLength <= 65;
  const descLength = description.length;
  const descLengthOk = descLength >= 120 && descLength <= 160;

  let seoScore = 0;
  const seoIssues = [];
  const seoPassed = [];
  if (title && title !== parsedUrl.hostname) { seoScore += 10; seoPassed.push('Title tag present'); } else seoIssues.push('Missing or generic title tag');
  if (titleLengthOk) { seoScore += 5; seoPassed.push('Title length optimal (30-65 chars)'); } else seoIssues.push(`Title length ${titleLength} chars (optimal: 30-65)`);
  if (description && description !== 'No description available.') { seoScore += 10; seoPassed.push('Meta description present'); } else seoIssues.push('Missing meta description');
  if (descLengthOk) { seoScore += 5; seoPassed.push('Description length optimal (120-160 chars)'); } else seoIssues.push(`Description length ${descLength} chars (optimal: 120-160)`);
  if (hasH1) { seoScore += 10; seoPassed.push('H1 tag found'); } else seoIssues.push('No H1 tag found');
  if (!multipleH1) { seoScore += 5; seoPassed.push('Single H1 tag (best practice)'); } else seoIssues.push(`Multiple H1 tags detected (${headings.h1})`);
  if (totalImages === 0 || missingAlts === 0) { seoScore += 10; seoPassed.push('All images have alt attributes'); } else seoIssues.push(`${missingAlts} of ${totalImages} images missing alt text`);
  if (canonical !== 'Not set') { seoScore += 5; seoPassed.push('Canonical URL declared'); } else seoIssues.push('No canonical URL set');
  if (viewportMeta !== 'Not set') { seoScore += 5; seoPassed.push('Viewport meta tag present (mobile-friendly)'); } else seoIssues.push('No viewport meta tag (not mobile-friendly)');
  if (hasOG) { seoScore += 10; seoPassed.push(`Open Graph tags found (${Object.keys(ogTags).length} properties)`); } else seoIssues.push('No Open Graph meta tags');
  if (keywords !== 'None') { seoScore += 5; seoPassed.push('Keywords meta tag present'); } else seoIssues.push('No keywords meta tag');
  if (robotsMeta !== 'Not set') { seoScore += 5; seoPassed.push('Robots meta directive found'); } else seoIssues.push('No robots meta tag (defaults to index,follow)');
  if (jsonLdBlocks.length > 0) { seoScore += 5; seoPassed.push(`Structured data found: ${jsonLdBlocks.join(', ')}`); } else seoIssues.push('No JSON-LD structured data');
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 300) { seoScore += 5; seoPassed.push(`Sufficient content length (${wordCount} words)`); } else seoIssues.push(`Thin content: only ${wordCount} words (300+ recommended)`);

  let seoGrade;
  if (seoScore >= 90) seoGrade = 'A+';
  else if (seoScore >= 80) seoGrade = 'A';
  else if (seoScore >= 70) seoGrade = 'B';
  else if (seoScore >= 60) seoGrade = 'C';
  else if (seoScore >= 50) seoGrade = 'D';
  else seoGrade = 'F';

  return {
    doc,
    seo: { score: seoScore, grade: seoGrade, headings, hasH1, multipleH1, titleLength, descriptionLength: descLength, totalImages, missingAlts, keywords, canonical, robotsMeta, viewportMeta, charset, openGraph: ogTags, hasTwitterCard, structuredData: jsonLdBlocks, internalLinks, externalLinks, nofollowLinks, topKeywords, issues: seoIssues, passed: seoPassed, wordCount },
  };
}

// robots.txt: the group for AchivexSpider, or else *, and the longest matching rule wins.
export function robotsAllows(robotsText, url, agent = 'AchivexSpider') {
  const groups = [];
  let current = null, lastWasAgent = false;
  for (const line of String(robotsText).split(/\r?\n/)) {
    const clean = line.replace(/#.*/, '').trim();
    const m = clean.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) groups.push(current = { agents: [], rules: [] });
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (key === 'allow' || key === 'disallow')) current.rules.push({ allow: key === 'allow', path: value });
    }
  }
  const mine = groups.filter(g => g.agents.some(a => a !== '*' && agent.toLowerCase().includes(a)));
  const rules = (mine.length ? mine : groups.filter(g => g.agents.includes('*'))).flatMap(g => g.rules);
  const path = new URL(url).pathname + new URL(url).search;
  let best = null;
  for (const r of rules) {
    if (!r.path) continue;
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return best ? best.allow : true;
}
