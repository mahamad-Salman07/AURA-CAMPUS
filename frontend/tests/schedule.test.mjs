import assert from 'node:assert/strict';
const START='2026-06-29',END='2026-11-03';
function valid(r){return /^24AFAID\d{3}$/.test(r)&&+r.slice(-3)>=1&&+r.slice(-3)<=114}
assert(valid('24AFAID001'));assert(valid('24AFAID058'));assert(valid('24AFAID059'));assert(valid('24AFAID114'));assert(!valid('24AFAID115'));assert(!valid('24AFAID000'));assert(START<END);console.log('AURA schedule boundary tests: PASS');
