/**
 * Google SEO helpers — canonical URLs, Search Console verification slot
 * Set SITE_BASE to your live URL after publishing.
 */
(function () {
  const SITE_BASE = (
    document.querySelector('meta[name="site-base"]')?.content || 'https://www.physicsfuture.com'
  ).replace(/\/$/, '');

  const path = window.location.pathname.split('/').pop() || 'index.html';
  const canonicalPath = path === 'index.html' ? '' : path;
  const canonicalUrl = `${SITE_BASE}/${canonicalPath}`;

  if (!document.querySelector('link[rel="canonical"]')) {
    const link = document.createElement('link');
    link.rel = 'canonical';
    link.href = canonicalUrl;
    document.head.appendChild(link);
  }

  if (!document.querySelector('meta[name="robots"]')) {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'index, follow, max-image-preview:large';
    document.head.appendChild(robots);
  }
})();
