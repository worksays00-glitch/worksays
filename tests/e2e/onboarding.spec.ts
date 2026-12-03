import {test,expect} from '@playwright/test';
for(const [role,label,name,destination] of [['worker','I’m a skilled worker','Your name','/create'],['employer','I’m a contractor or company','Company / crew name','/workers']]){
 test(`phase1 ${role} chooses role and minimum details`,async({page})=>{
  await page.goto('/onboarding');
  await expect(page.getByRole('button',{name:'I’m a skilled worker',exact:true})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'I’m a contractor or company',exact:true})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'Save and continue'})).toHaveCount(0);
  await page.getByRole('button',{name:label,exact:true}).click();
  await page.getByLabel(name,{exact:true}).fill('Phase One Test');
  await page.getByLabel('Area / city').fill('Mumbai');
  await page.getByRole('button',{name:'Electrician',exact:true}).click();
  await page.getByRole('button',{name:'Save and continue'}).click();
  await expect(page).toHaveURL(new RegExp(destination+'$'));
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}

