import {test,expect} from '@playwright/test';
test('native app web preview: explicit role, minimum setup, directory and request',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Try fictional demo',exact:true}).click();
 await expect(page.getByRole('button',{name:'Save and continue',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'I’m a contractor or company',exact:true}).click();
 await page.getByLabel('Company / crew name',{exact:true}).fill('Synthetic crew');
 await page.getByLabel('Area / city',{exact:true}).fill('Pune');
 await page.getByRole('button',{name:'Plumber',exact:true}).click();
 await page.getByRole('button',{name:'Save and continue',exact:true}).click();
 await page.getByLabel('Search trade',{exact:true}).fill('Plumber');await page.getByLabel('Search area',{exact:true}).fill('Pune');
 await page.getByRole('button',{name:'See profile and work',exact:true}).click();
 await page.getByRole('button',{name:'Connect',exact:true}).click();
 await expect(page.getByRole('button',{name:'Request pending',exact:true})).toBeDisabled();
 await page.screenshot({path:'output/native-app-web-preview.png',fullPage:true});
});

