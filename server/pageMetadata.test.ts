import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DEFAULT_SITE_CONFIG } from '../src/data/projectData.ts';
import { MY_LAM_FAQS } from '../src/data/myLamFacts.ts';
import { projectSchema } from '../src/services/projectSchema.ts';
import { getRouteMetadata, resolveRouteFromLocation } from '../src/services/routing.ts';
import { defaultOrigin, pageDocument, siteOrigin } from './pageMetadata.ts';

const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const origin = 'https://example.org';
const home = pageDocument(template, getRouteMetadata('public'), defaultOrigin);

test('Static build and Express publish one consistent head for each route', () => {
  for (const path of ['/', '/du-an', '/dang-nhap', '/khach-hang', '/doi-tac/du-an', '/quan-tri/khach-hang']) {
    const { view, tab, partnerTab } = resolveRouteFromLocation(path);
    const meta = getRouteMetadata(view, tab, partnerTab);
    const html = pageDocument(home, meta, origin);
    assert.equal(html.match(/<title>/g)?.length, 1);
    assert.ok(html.includes(`<title>${meta.title}</title>`));
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
    assert.ok(html.includes(`property="og:url" content="${origin}${path}"`));
    assert.ok(html.includes(`property="og:image" content="${origin}/og-cover.jpg"`));
    assert.ok(html.includes(`property="og:title" content="${meta.title}"`));
    assert.ok(html.includes(`name="twitter:description" content="${meta.description}"`));
    assert.equal(html.includes('noindex, nofollow'), !['/', '/du-an'].includes(path));
    assert.equal(html.includes('application/ld+json'), path === '/');
    assert.ok(!html.includes(defaultOrigin));
    assert.ok(html.includes('id="root"'));
  }
});

test('Project schema matches the displayed FAQ and respects disabled sections', () => {
  const items = JSON.parse(projectSchema(origin))['@graph'];
  assert.equal(items[0].image, origin + '/og-cover.jpg');
  assert.deepEqual(items[1].mainEntity, MY_LAM_FAQS.map(({ question, answer }) => ({
    '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
  })));
  assert.ok(!projectSchema(origin, false).includes('FAQPage'));
});

test('Only the configured HTTP(S) origin is used in page metadata', () => {
  assert.equal(siteOrigin(' https://example.org/private?tag=a#anchor '), origin);
  assert.equal(siteOrigin('http://localhost:1234/'), 'http://localhost:1234');
  for (const input of [undefined, '', 'invalid', 'data:text/plain,sample', 'https://a:b@example.org']) {
    assert.equal(siteOrigin(input), defaultOrigin);
  }
  const meta = { ...getRouteMetadata('public'), title: 'A & B <place>', description: '"Mỹ Lâm" & <x>' };
  const html = pageDocument(home, meta, origin);
  assert.ok(html.includes('<title>A &amp; B &lt;place&gt;</title>'));
  assert.ok(html.includes('content="&quot;Mỹ Lâm&quot; &amp; &lt;x&gt;"'));
});

test('The default title is consistent and admin changes apply to the homepage alone', () => {
  const title = 'Tiêu đề riêng của dự án';
  assert.equal(getRouteMetadata('public').title, DEFAULT_SITE_CONFIG.seoTitle);
  assert.equal(getRouteMetadata('public', 'dashboard', 'overview', '  ').title, DEFAULT_SITE_CONFIG.seoTitle);
  assert.equal(getRouteMetadata('public', 'dashboard', 'overview', title).title, title);
  for (const route of ['login', 'projects', 'admin'] as const) {
    assert.equal(getRouteMetadata(route, 'dashboard', 'overview', title).title, getRouteMetadata(route).title);
  }
});
