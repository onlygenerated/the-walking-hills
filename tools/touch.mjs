import {run} from './browser.mjs'
await run(async(p,tap,snap)=>{
 await snap('practice')
 await tap('Pike')
 await snap('selected')
 await tap('Warden')
 await snap('swap')
 await tap('Commit')
})
