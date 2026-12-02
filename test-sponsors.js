const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

  // Check if sponsor data is in window.SITE_CONFIG or similar
  const hasSponsors = await page.evaluate(() => {
    return typeof window.sponsors !== 'undefined' || 
           (typeof window.SITE_CONFIG !== 'undefined' && window.SITE_CONFIG.sponsors);
  });
  console.log('Sponsors in JS:', hasSponsors);

  // Check page content for sponsor strip
  const content = await page.content();
  const hasSponsorStrip = content.includes('sponsor-strip');
  console.log('Sponsor strip in HTML:', hasSponsorStrip);

  // Check for featured-grid-3
  const hasFeaturedGrid = content.includes('featured-grid-3');
  console.log('Featured grid in HTML:', hasFeaturedGrid);

  // Check for news cards
  const cards = await page.locator('.card, .news-card, article').count();
  console.log('Cards/articles found:', cards);

  await browser.close();
})();
