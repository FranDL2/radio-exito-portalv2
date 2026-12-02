const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(1000);
  
  const content = await page.content();
  
  // Find the end of featured-grid-3 section and what follows
  const idx = content.indexOf('</div>'); // close featured-grid-3
  if (idx > -1) {
    // Find the second closing div (container close)
    const idx2 = content.indexOf('</div>', idx + 6);
    const idx3 = content.indexOf('</div>', idx2 + 6);
    console.log('After featured-grid-3 (500 chars):', content.substring(idx3, idx3 + 500));
  }
  
  await browser.close();
})();
