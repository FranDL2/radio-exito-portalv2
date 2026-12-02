const Eleventy = require('@11ty/eleventy');
const config = require('./.eleventy.js');

const elev = new Eleventy('', '', { config });
const template = elev.getTemplate('src/index.njk');

async function test() {
  const context = await elev.getTemplateMap().get('src/index.njk').getData();
  console.log('Data keys:', Object.keys(context));
  console.log('Has sponsors:', !!context.sponsors);
  if (context.sponsors) {
    console.log('Sponsors:', JSON.stringify(context.sponsors, null, 2));
  }
}

test().catch(console.error);
