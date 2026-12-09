import assert from 'node:assert/strict';
export function assertPreserved(actual,previous){if(previous&&typeof previous==='object'){if(Array.isArray(previous))assert.equal(actual.length,previous.length);for(const key of Object.keys(previous))assertPreserved(actual[key],previous[key]);}else assert.deepEqual(actual,previous);}
