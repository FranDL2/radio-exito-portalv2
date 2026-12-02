const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Check the raw template data
  const response = await page.goto('http://localhost:8080/seed.json');
  const seedJson = await response.json();
  console.log('Seed sponsors:', seedJson.sponsors);
  
  // Check a simpler approach - test if the template has access to sponsors
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(1000);
  
  const content = await page.content();
  
  // Search for any reference to the sponsor images
  const hasBanner = content.includes('banner-manana') || content.includes('tile-diario') || content.includes('tile-manana') || content.includes('tile-mic');
  console.log('Has banner images:', hasBanner);
  
  await browser.close();
})();
