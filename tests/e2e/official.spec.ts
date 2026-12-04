import {test,expect} from '@playwright/test';
test('official public profile and consent controls fit desktop and mobile',async({page})=>{
 await page.goto('/worksays');
 await expect(page.getByRole('heading',{name:'Let Your Work Speak.'})).toBeVisible();
 await expect(page.getByText('@worksays · Official WorkSays Community')).toBeVisible();
 await page.getByRole('button',{name:'About',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Skills deserve a stage.'})).toBeVisible();
 await page.getByRole('button',{name:'No thanks',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('worksays-analytics'))).toBe('no');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 await page.getByRole('button',{name:'Videos',exact:true}).click();
 await expect(page.getByRole('heading',{name:'The next story starts here'})).toBeVisible();
});
test('content studio never grants demo visitors publishing access',async({page})=>{
 await page.goto('/admin/content-studio');
 await expect(page.getByText('Content staff access required')).toBeVisible();
 await expect(page.getByRole('button',{name:'Publish now',exact:true})).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
