
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { suggestCategory } from '../../frontend/src/classifier.js';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node backend/scripts/evaluate_sasria.mjs <student_grievances.jsonl>');
  process.exit(2);
}

const labels = new Map([
  ['funding', 'Funding and financial aid'],
  ['student debt', 'Fees and financial exclusion'],
  ['accommodation', 'Accommodation'],
  ['academic access', 'Academic concerns'],
  ['campus services', 'Campus services and infrastructure'],
]);
const results = new Map();
let rows = 0;
let evaluated = 0;
let correct = 0;
let unusable = 0;
const unmapped = new Map();

const lines = createInterface({input: createReadStream(path, {encoding:'utf8'}), crlfDelay:Infinity});
for await (const raw of lines) {
  const line = raw.trim();
  if (!line) continue;
  rows++;
  let record;
  try {
    record = JSON.parse(line);
  } catch {
    throw new Error(`Invalid JSON in grievance record ${rows}.`);
  }
  const category = String(record?.grievance_category ?? '').trim().toLowerCase();
  const text = record?.grievance_description;
  if (!category || typeof text !== 'string' || !text.trim()) {
    unusable++;
    continue;
  }
  const expected = labels.get(category);
  if (!expected) {
    unmapped.set(category, (unmapped.get(category) || 0) + 1);
    continue;
  }
  const passed = suggestCategory(text) === expected;
  const group = results.get(expected) ?? {evaluated:0, correct:0};
  group.evaluated++;
  group.correct += Number(passed);
  results.set(expected, group);
  evaluated++;
  correct += Number(passed);
}

console.log(JSON.stringify({
  model:'Repository keyword-category baseline',
  rows,
  evaluated,
  correct,
  accuracy:evaluated ? correct/evaluated : null,
  unusable,
  unmapped:Object.fromEntries(unmapped),
  byCategory:Object.fromEntries(results),
}, null, 2));
if (!evaluated) process.exitCode = 1;
