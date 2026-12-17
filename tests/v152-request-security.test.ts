import test from 'node:test';
import assert from 'node:assert/strict';
import { checkMutationOrigin } from '../src/lib/request-security.ts';
const req=(origin:string|null)=>({url:'https://mehfilo.example/api/orders',headers:{get:(name:string)=>name==='origin'?origin:null}});
test('reject hostile origin and malformed origin',()=>{
 assert.equal(checkMutationOrigin(req('https://attacker.example')),false);
 assert.equal(checkMutationOrigin(req('://invalid')),false);
});
test('accept matching request origin',()=>{
 assert.equal(checkMutationOrigin(req('https://mehfilo.example')),true);
});
