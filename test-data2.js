const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

  // Check what's in the template by looking at the rendered page
  const content = await page.content();
  
  // Search for sponsor-strip or marcaee
  const hasMarquee = content.includes('marquee');
  const hasSponsorStrip = content.includes('sponsor-strip');
  console.log('Has marquee:', hasMarquee);
  console.log('Has sponsor-strip:', hasSponsorStrip);
  
  // Check for any reference to sponsors in the page
  const sponsorsMatches = content.match(/sponsor/gi);
  console.log('Sponsor mentions:', sponsorsMatches ? sponsorsMatches.length : 0);

  await browser.close();
})();
