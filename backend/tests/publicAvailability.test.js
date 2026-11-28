import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePublicAvailability } from '../services/publicAvailabilityRules.js';
const date = '2030-01-01';
const record = (stage, start, end) => ({stage, start_time: `${date}T${start}:00+05:30`, end_time: `${date}T${end}:00+05:30`});
const main = record('main_hall','08:00','14:00');
const mini = record('mini_hall','16:00','22:00');
const run = (reservations, stage='mini_hall', overrides={}) => calculatePublicAvailability({date,stage,reservations,buffers:{main_hall:{beforeMinutes:120,afterMinutes:120},mini_hall:{beforeMinutes:60,afterMinutes:60}},now:0,...overrides});
for (const [name, actual, expected] of [
 ['empty',run([]),{status:'available'}],
 ['main buffer for mini',run([main]),{status:'available',availableFrom:'16:00'}],
 ['main once',run([main],'main_hall'),{status:'unavailable'}],
 ['afternoon mini buffer',run([mini],'main_hall'),{status:'available',availableUntil:'15:00'}],
 ['two reservations',run([main,mini]),{status:'unavailable'}],
 ['long reservation',run([record('mini_hall','08:00','16:01')]),{status:'unavailable'}],
 ['exact four',run([record('mini_hall','08:00','16:00')]),{status:'available',availableFrom:'17:00'}],
 ['no morning candidate after noon',run([mini],'mini_hall',{now:Date.parse(`${date}T12:00:00+05:30`)}),{status:'unavailable'}],
 ['morning ends early',run([record('mini_hall','07:00','09:00')]),{status:'available',availableFrom:'12:00'}],
 ['buffer crosses midnight',run([main],'mini_hall',{buffers:{main_hall:{beforeMinutes:0,afterMinutes:720}}}),{status:'unavailable'}],
 ['invalid record',run([{stage:'mini_hall'}]),{status:'unavailable'}],
]) test(name,()=>assert.deepEqual(actual,expected));
