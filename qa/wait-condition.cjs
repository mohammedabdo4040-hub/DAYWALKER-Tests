'use strict';
// Playwright's predicate poll treats a Promise as truthy before its boolean resolves.
// Await each asynchronous database read in Node, then retry the resolved condition.
async function waitCondition(page, predicate, arg, {timeout=15000}={}) {
 const deadline=Date.now()+timeout;
 do {if(await page.evaluate(predicate,arg))return;await page.waitForTimeout(75);}while(Date.now()<deadline);
 throw Error('Persisted condition did not become true within '+timeout+'ms: '+predicate.toString().slice(0,160));
}
module.exports={waitCondition};
