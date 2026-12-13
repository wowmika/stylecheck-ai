import {test,expect} from 'playwright/test';

test('private check, coaching, comparison and wardrobe',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await page.getByRole('link',{name:'Check my style'}).click();
  await expect(page.getByRole('switch')).toBeChecked();
  await page.getByRole('button',{name:'Office'}).click();
  await page.getByLabel('Upload photo').setInputFiles('public/editorial.webp');
  await page.getByRole('button',{name:'Analyse my look'}).click();
  await expect(page.getByLabel('Style score 86 out of 100')).toBeVisible();
  await expect(page.getByText('Mock analysis · Canvas palette')).toBeVisible();
  await expect(page.locator('details')).toHaveCount(6);
  await page.getByRole('button',{name:'Save items to Wardrobe'}).click();
  await expect(page.getByText('Saved to wardrobe.')).toBeVisible();
  await page.getByRole('button',{name:'How can I improve my score?'}).click();
  await page.getByRole('checkbox').first().check();
  await page.getByRole('link',{name:'Retake / Upload Improved Photo'}).click();
  await page.getByLabel('Upload photo').setInputFiles('public/editorial.webp');
  await page.getByRole('button',{name:'Compare looks'}).click();
  await expect(page.getByText('(+6)')).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(6);
  await expect(page.getByRole('slider')).toBeVisible();
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('link',{name:'Wardrobe'}).click();
  await page.getByRole('button',{name:'Suggest an Outfit from My Wardrobe'}).click();
  await expect(page.getByRole('status')).toContainText('Tailored blazer');
});

test('invalid photo request is rejected',async({request})=>{
  const response=await request.post('/api/analyze',{data:{photo:'broken'}});
  expect(response.status()).toBe(400);
});

test('health reports the isolated guest test mode without secrets',async({request})=>{
  const response=await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    build:'running',analysisMode:'mock',aiConfigured:true,supabase:'guest',
    guestQuota:'bypass',ready:true
  });
});
