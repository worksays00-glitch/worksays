import {defineConfig} from '@playwright/test';
import path from 'node:path';
export default defineConfig({testDir:'./integration',workers:1,timeout:90000,outputDir:'../test-results-integration',use:{trace:'retain-on-failure'},webServer:[
 {command:'npm run start',cwd:path.resolve(__dirname,'..'),url:'http://127.0.0.1:3100',timeout:120000},
 {command:'python3 -m http.server 3200 --bind 127.0.0.1 --directory apps/mobile/web-test',cwd:path.resolve(__dirname,'..'),url:'http://127.0.0.1:3200'}
]});

