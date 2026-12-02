const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

  // Check what's available in template
  const result = await page.evaluate(() => {
    // Check if sponsors global data exists
    return {
      hasSponsorsVar: typeof window.sponsors !== 'undefined',
      siteConfig: typeof window.SITE_CONFIG !== 'undefined' ? Object.keys(window.SITE_CONFIG) : null,
      windowKeys: Object.keys(window).filter(k => k.toLowerCase().includes('sponsor'))
    };
  });
  console.log('Window check:', result);

  // Also check the JSON seed
  const seed = await page.goto('http://localhost:8080/seed.json');
  const seedJson = await seed.json();
  console.log('Seed.json sponsors:', seedJson.sponsors ? seedJson.sponsors.length : 'none');

  await browser.close();
})();
