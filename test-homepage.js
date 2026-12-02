const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

  // Check for required containers
  const containers = [
    '#featured-news-grid',
    '#sponsors-section', 
    '#latest-coverage',
    '#reviews-container'
  ];

  console.log('=== Container Check ===');
  for (const sel of containers) {
    const exists = await page.locator(sel).count() > 0;
    console.log(`${sel}: ${exists ? 'FOUND' : 'MISSING'}`);
  }

  // Check for hero
  const hero = await page.locator('.hero').count();
  console.log(`\nHero section: ${hero > 0 ? 'FOUND' : 'MISSING'}`);

  // Check featured news grid (3 cards)
  const featuredCards = await page.locator('.featured-grid-3 .news-card, .featured-grid-3 article').count();
  console.log(`Featured news cards: ${featuredCards}`);

  // Check sponsor strip
  const sponsors = await page.locator('.sponsor-strip').count();
  console.log(`Sponsor strip: ${sponsors > 0 ? 'FOUND' : 'MISSING'}`);

  // Check CSS version
  const cssLink = await page.locator('link[rel="stylesheet"]').getAttribute('href');
  console.log(`\nCSS href: ${cssLink}`);

  // Check hover scale in CSS (via computed style)
  const sponsorCard = page.locator('.marquee-item .sponsor-card').first();
  if (await sponsorCard.count() > 0) {
    const hoverStyles = await sponsorCard.evaluate(el => {
      const style = window.getComputedStyle(el);
      return style.transform;
    });
    console.log(`Sponsor card default transform: ${hoverStyles}`);
  }

  // Check .marquee padding
  const marquee = await page.locator('.marquee').first();
  if (await marquee.count() > 0) {
    const padding = await marquee.evaluate(el => window.getComputedStyle(el).padding);
    console.log(`.marquee padding: ${padding}`);
  }

  // Screenshot for visual verification
  await page.screenshot({ path: 'homepage-test.png', fullPage: true });
  console.log('\nScreenshot saved: homepage-test.png');

  await browser.close();
})();
