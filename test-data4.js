const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Check if sponsors is available in template by adding debug to index.njk temporarily
  // Let's check what variables are available in the template context
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(1000);
  
  const content = await page.content();
  
  // Check for the actual rendered HTML of the sponsor strip section
  console.log('Full page length:', content.length);
  
  // Search for the section where sponsor strip should be (after featured-grid-3)
  const idx = content.indexOf('featured-grid-3');
  if (idx > -1) {
    console.log('Context after featured-grid-3:', content.substring(idx, idx + 500));
  }
  
  await browser.close();
})();
