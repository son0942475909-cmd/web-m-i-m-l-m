import type { RouteMetadata } from '../src/services/routing.ts';
import { projectSchema } from '../src/services/projectSchema.ts';

export const defaultOrigin = 'https://vinhomesmylam.vn';

// Never use Host or forwarded headers to construct canonical, sitemap or social links.
export function siteOrigin(value?: string): string {
  try {
    const url = new URL(value || defaultOrigin);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.origin;
  } catch {
    // A missing or invalid setting falls back to the site's public origin.
  }
  return defaultOrigin;
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

// Vite supplies the home head for static hosting. Express replaces just this block for direct links.
export function pageDocument(template: string, meta: RouteMetadata, origin: string) {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const url = escapeHtml(origin + meta.canonicalPath);
  const image = escapeHtml(origin + '/og-cover.jpg');
  const schema = meta.canonicalPath === '/'
    ? `<script id="project-schema" type="application/ld+json">${projectSchema(origin)}</script>` : '';
  return template.replace(/<!-- page-meta -->[\s\S]*?<!-- end-page-meta -->/, () => `<!-- page-meta -->
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="robots" content="${meta.robots}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    ${schema}
    <!-- end-page-meta -->`);
}
