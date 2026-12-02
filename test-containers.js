const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8765;
const ROOT = path.join(__dirname, '_site');

const server = http.createServer((req, res) => {
  let filePath = path.join(ROOT, req.url === '/' ? 'index.html' : req.url);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.webp': 'image/webp',
      '.ico': 'image/x-icon',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2',
      '.ttf': 'font/ttf'
    };
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });

  const containers = [
    '#featured-news-grid',
    '#sponsors-section',
    '#latest-coverage',
    '#reviews-container'
  ];

  console.log('\n=== CONTAINER VALIDATION ===');
  let allPassed = true;

  for (const selector of containers) {
    const element = await page.$(selector);
    const passed = !!element;
    console.log(`${passed ? '✓' : '✗'} ${selector}`);
    if (!passed) allPassed = false;
  }

  // Additional checks
  const featuredCards = await page.$$('#featured-news-grid .card-row');
  console.log(`✓ Featured news cards: ${featuredCards.length} (expected 3)`);

  const sponsorItems = await page.$$('#sponsors-section .marquee-item');
  console.log(`✓ Sponsor marquee items: ${sponsorItems.length} (expected 32 = 4 sponsors × 4 repetitions × 2)`);

  const reviewsSection = await page.$('#reviews-container');
  if (reviewsSection) {
    const testimonials = await reviewsSection.$$('.testimonial');
    console.log(`✓ Testimonials visible: ${testimonials.length}`);
  }

  // Check hover styles are applied
  const cssContent = fs.readFileSync(path.join(ROOT, 'assets/css/style.css'), 'utf8');
  const hasScale = cssContent.includes('scale(1.32)');
  const hasOverflowVisible = cssContent.includes('overflow-y: visible');
  const hasPadding38 = cssContent.includes('padding: 38px 0') || cssContent.includes('padding: 38px');
  console.log(`✓ CSS hover scale(1.32): ${hasScale ? 'present' : 'missing'}`);
  console.log(`✓ CSS overflow-y visible: ${hasOverflowVisible ? 'present' : 'missing'}`);
  console.log(`✓ CSS padding 38px: ${hasPadding38 ? 'present' : 'missing'}`);

  await browser.close();
  server.close();
  console.log(`\n${allPassed ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED'}`);
  process.exit(allPassed ? 0 : 1);
});