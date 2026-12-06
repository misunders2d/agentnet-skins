import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// Resolve while the invoking HOME still owns Playwright's installed browser cache.
export function browserEnvironment(env=process.env){
 const playwright=env.AGENTNET_PLAYWRIGHT||require.resolve('playwright');
 const executable=path.resolve(env.AGENTNET_CHROMIUM||require(playwright).chromium.executablePath());
 return {AGENTNET_PLAYWRIGHT:playwright,AGENTNET_CHROMIUM:executable};
}
// Both runners: fail before any suite starts when the resolved browser cannot run.
export function checkedBrowserEnvironment(env=process.env){
 const browser=browserEnvironment(env);
 try{fs.accessSync(browser.AGENTNET_CHROMIUM,fs.constants.X_OK);}catch{throw Error('Chromium not executable at '+browser.AGENTNET_CHROMIUM+': run `npx playwright install chromium` or set AGENTNET_CHROMIUM');}
 return browser;
}
