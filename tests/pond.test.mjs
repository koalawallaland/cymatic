import test from 'node:test';import assert from 'node:assert/strict';import {makeSlide,startEncounter,step,species} from '../works/cell-3d/pond-model.js';
test('pond contains all four illustrated biological groups',()=>{const s=makeSlide();for(const group of species)assert.ok(s.objects.some(o=>o.type===group.id));assert.equal(s.encounter,false);});
test('pursuit demonstration reaches contact with no fabricated population loss',()=>{const s=makeSlide();startEncounter(s);for(let i=0;i<500;i++)step(s,.05,.2);assert.equal(s.contact,true);assert.equal(s.encounter,false);assert.equal(s.objects.length,7);assert.match(s.event,/illustrative encounter/);});
test('movement remains bounded and finite in strong water current',()=>{const s=makeSlide();for(let i=0;i<10000;i++)step(s,.05,1);for(const o of s.objects)assert.ok(Math.hypot(o.x,o.y)<=220&&Number.isFinite(o.a));});

test('invalid elapsed time and current cannot corrupt the slide',()=>{const s=makeSlide();step(s,NaN,Infinity);assert.equal(s.time,0);step(s,.05,NaN);for(const o of s.objects)assert.ok(Number.isFinite(o.x)&&Number.isFinite(o.y)&&Number.isFinite(o.a));});
test('restarting pursuit clears prior contact',()=>{const s=makeSlide();startEncounter(s);for(let i=0;i<500;i++)step(s,.05,.2);assert.equal(s.contact,true);startEncounter(s);assert.equal(s.contact,false);assert.equal(s.encounter,true);});
