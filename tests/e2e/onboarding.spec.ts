import { test, expect } from "@playwright/test";
test("simple worker profile saves experience and sharing preference", async ({page})=>{
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', {value:{writeText: async (value:string) => {sessionStorage.setItem('test-shared-url',value);}}, configurable:true}); });
  await page.goto('/onboarding');
  await page.getByLabel('Your name',{exact:true}).fill('Ravi Test');
  await page.getByLabel('Your profession').fill('Electrician');
  await page.getByLabel('Years of experience').fill('5');
  await page.getByLabel('City / area').fill('Mumbai');
  await page.getByLabel('Allow anyone with my profile link').check();
  await page.getByRole('button',{name:'Create my profile',exact:true}).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole('heading',{name:'Ravi Test'})).toBeVisible();
  await expect(page.getByText('5 years of experience · Mumbai')).toBeVisible();
  await expect(page.getByRole('button',{name:'Share profile',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Copy profile link',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Profile link copied');
  expect(await page.evaluate(()=>sessionStorage.getItem('test-shared-url'))).toMatch(/\/profile\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('link',{name:'Add photo / video'})).toHaveAttribute('href','/create');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  await page.screenshot({path:`output/worker-profile-${page.viewportSize()!.width}.png`});
  await page.getByRole('link',{name:'Edit profile',exact:true}).click();
  await expect(page.getByLabel('Years of experience')).toHaveValue('5');
  await page.getByLabel('Allow anyone with my profile link').uncheck();
  await page.getByRole('button',{name:'Save profile',exact:true}).click();
  await expect(page.getByRole('button',{name:'Share profile',exact:true})).toHaveCount(0);
});
test('four main navigation links and private sharing default',async({page},info)=>{
 await page.goto('/profile/edit');
 await expect(page.getByLabel('Allow anyone with my profile link')).not.toBeChecked();
 const nav=page.getByRole('navigation',{name:info.project.name==='mobile'?'Mobile navigation':'Primary navigation',exact:true});
 await expect(nav.getByRole('link')).toHaveCount(4);
});

test('three fictional examples are labelled and cannot contact anyone',async({page})=>{
 await page.goto('/examples');
 await expect(page.getByText('DEMO PROFILE',{exact:true})).toHaveCount(3);
 for(const button of await page.getByRole('button',{name:'Contact � demo',exact:true}).all()) await expect(button).toBeDisabled();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
});

