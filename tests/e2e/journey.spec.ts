import sharp from 'sharp';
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
  const comparing=page.waitForRequest(r=>r.url().endsWith('/api/compare'));
  await page.getByRole('button',{name:'Compare looks'}).click();
  expect((await comparing).postDataBuffer()!.length).toBeLessThan(3800000);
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
    build:'running',providerHost:'vision.invalid',analysisMode:'mock',aiConfigured:true,supabase:'guest',
    guestQuota:'bypass',ready:true
  });
});

test('12MP camera input strips device and GPS metadata and stays inside the viewport',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.name));
  page.on('console',msg=>{if(msg.type()==='error') errors.push('browser error');});
  const buffer=await sharp('public/editorial.webp').resize(3000,4000).withExif({
    IFD0:{Make:'TESTDEVICE'},
    IFD3:{GPSLatitudeRef:'N',GPSLatitude:'22/1 34/1 0/1',GPSLongitudeRef:'E',GPSLongitude:'88/1 21/1 0/1'}
  }).jpeg({quality:95}).toBuffer();
  const exif=(await sharp(buffer).metadata()).exif;
  expect(exif?.includes('TESTDEVICE')).toBe(true);
  expect(exif?.includes(Buffer.from([0x25,0x88]))).toBe(true);
  await page.goto('/analyze');
  await expect(page.getByRole('switch')).toBeChecked();
  const camera=page.getByLabel('Camera',{exact:true});
  await expect(camera).toHaveAttribute('capture','environment');
  await camera.setInputFiles([]);
  await expect(page.getByLabel('Upload photo')).toBeAttached();
  await camera.setInputFiles({name:'portrait.jpg',mimeType:'image/jpeg',buffer});
  await expect(page.getByRole('button',{name:'Analyse my look'})).toBeEnabled();
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  const sent=page.waitForRequest(r=>r.url().endsWith('/api/analyze'));
  await page.getByRole('button',{name:'Analyse my look'}).click();
  const request=await sent;
  expect(request.postDataBuffer()!.length).toBeLessThan(1550000);
  const {privacy,photo}=request.postDataJSON();
  expect(privacy).toBe(true);
  const decoded=Buffer.from(photo.image.split(',')[1],'base64');
  const meta=await sharp(decoded).metadata();
  expect(meta).toMatchObject({format:'jpeg',height:1280,width:960});
  expect(meta.exif).toBeUndefined();
  expect(decoded.includes('TESTDEVICE')).toBe(false);
  await expect(page.getByLabel('Style score 86 out of 100')).toBeVisible();
  expect(await page.evaluate(()=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage)].join(''))).not.toContain('base64');
  expect(errors).toEqual([]);
});
