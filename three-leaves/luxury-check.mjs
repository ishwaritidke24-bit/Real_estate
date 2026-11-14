import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({channel:'msedge',headless:true});
const page = await browser.newPage();
try {
 for (const [width,height] of [[1440,900],[390,844],[375,667],[844,390]]) {
  await page.setViewportSize({width,height});
  await page.goto('http://127.0.0.1:5173');
  await expect(page.locator('.loading-panel')).toHaveCount(0,{timeout:30000});
  await page.getByRole('button',{name:'SCROLL TO EXPLORE'}).click();
  await expect(page.locator('h2')).toHaveText('Floor separation');
  await page.getByRole('button',{name:'REVERSE TO RETURN'}).click();
  await expect(page.locator('h2')).toHaveText('Exterior reveal');
  const layout=await page.evaluate(()=>{const r=document.querySelector('.controls').getBoundingClientRect(); const f=document.querySelector('.film').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,controlsBottom:r.bottom,videoHeight:f.height,height:innerHeight}});
  if(layout.overflow || layout.controlsBottom>height+2 || layout.videoHeight<80) throw Error(JSON.stringify(layout));
  await page.screenshot({path:`validation/luxury-${width}.png`});
  console.log(width,height,layout);
 }
} finally {await browser.close()}
