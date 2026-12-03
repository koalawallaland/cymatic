import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,normalizeState,transfer,addSeed} from '../zeptoverse/archive.js';
test('deposit and retrieve retain one location only',()=>{
 let s=initialState();s=transfer(s,'radio-coil','01');assert.equal(s.locations['radio-coil'],'01');s=normalizeState(JSON.parse(JSON.stringify(s)));assert.equal(s.locations['radio-coil'],'01');s=transfer(s,'radio-coil','satchel');assert.equal(s.locations['radio-coil'],'satchel');
});
test('reject wrong chamber and future edits',()=>{
 const s=initialState();assert.equal(transfer(s,'radio-coil','02'),s);assert.equal(transfer(s,'selene-message','satchel'),s);assert.equal(normalizeState({version:1,locations:{'selene-message':'satchel'}}).locations['selene-message'],'03');
});
test('custom echo persists and is retrievable',()=>{
 let s=addSeed(initialState(),'Lovely room','a memory','seed-test-1');assert.equal(s.custom[0].name,'Lovely room');assert.equal(s.locations['seed-test-1'],'02');s=transfer(s,'seed-test-1','satchel');s=normalizeState(JSON.parse(JSON.stringify(s)));assert.equal(s.locations['seed-test-1'],'satchel');
});
