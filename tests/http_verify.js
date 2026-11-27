const http = require('http');

async function testHttp() {
  try {
    const mainRes = await fetch('http://127.0.0.1:3000/');
    const mainHtml = await mainRes.text();
    console.log('Main Page HTTP Status:', mainRes.status, 'Has extension link:', mainHtml.includes('/extension.html'));

    const extRes = await fetch('http://127.0.0.1:3000/extension.html');
    const extHtml = await extRes.text();
    console.log('Extension Page HTTP Status:', extRes.status, 'Length:', extHtml.length, 'Has test-input:', extHtml.includes('id="test-input"'), 'Has contenteditable:', extHtml.includes('test-editable'));

    const jsRes = await fetch('http://127.0.0.1:3000/extension.js');
    console.log('Extension JS HTTP Status:', jsRes.status, 'Length:', (await jsRes.text()).length);

    process.exit(0);
  } catch (err) {
    console.error('Fetch error:', err.message);
    process.exit(1);
  }
}

testHttp();
