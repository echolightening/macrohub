// node tools/test_restaurant_sheets.mjs — expected totals come from the operator's own xlsx files.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('// ── Restaurant sheets');
const end = html.indexOf('const PROMPT_SYSTEM');
assert.ok(start > 0 && end > start);
const ctx = {};
vm.runInNewContext(html.slice(start, end) + '\nObject.assign(this,{applyRestaurantSheets,reconcileSheetJudge,SHEET_INDEX,SHEET_RULES});', ctx);
const { applyRestaurantSheets: apply, reconcileSheetJudge: rec, SHEET_RULES } = ctx;
const eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const macros = ({ cal, fat, satfat, carb, fiber, pro }) => ({ cal, fat, satfat, carb, fiber, pro });

// Round Rock Poke House Calculator.xlsx, Meal Builder!E3:K3 (sugar is not an app field), adjusted
// for the operator's Ahi Tuna override: +122 cal, +2 fat, -13 protein at 2x
const m = (id, multiple) => ({ name: id, sheet: 'poke:' + id, multiple, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
const bowl = { items: [m('brown-rice', 0.6), m('ahi-tuna', 2), m('shrimp', 1), m('citrus-ponzu', 1), m('house-on-fire', 1),
  m('avocado', 2), m('corn', 1), m('cucumber', 1), m('edamame', 1), m('red-cabbage', 1), m('seaweed-salad', 2), m('chili-flakes', 1),
  m('sesame-seeds', 1)], total: { cal: 1 } };
eq(macros(apply(bowl).total), { cal: 805.8, fat: 33.2, satfat: 3, carb: 58.6, fiber: 15.4, pro: 63 });

// halal guys.xlsx, Sheet1!D44:D49, including the combined beef + chicken rows
const h = (id, grams) => ({ name: id, sheet: 'halal:' + id, grams, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
const platter = { items: [h('beef-gyro', 130), h('chicken', 130), h('rice', 170), h('tomatoes', 30)], total: { cal: 1 } };
eq(macros(apply(platter).total), { cal: 1023, fat: 33, satfat: 13, carb: 92, fiber: 1, pro: 48 });

// ounces arrive as grams; a weight on a Poke item scales from the listed serving
assert.equal(apply({ items: [{ sheet: 'poke:white-rice', grams: 8 * 28.35 }], total: {} }).total.cal, 242);

// non-sheet items stay in the total; meals with no sheet item are untouched
const mixed = apply({ items: [m('shrimp', 1), { name: 'Boba', cal: 300, pro: 0, carb: 70, fat: 3, satfat: 2, fiber: 0 }], total: {} });
assert.equal(mixed.total.cal, 355);
assert.equal(mixed.items[1].name, 'Boba');
const plain = { items: [{ name: 'Burger', cal: 500 }], total: { cal: 777 } };
eq(apply(plain), plain);

// bad id or missing portion keeps the estimate and loses the tag
const bad = apply({ items: [{ name: 'X', sheet: 'poke:nope', multiple: 1, cal: 9 }, { name: 'Y', sheet: 'poke:corn', cal: 8 }], total: { cal: 17 } });
assert.equal(bad.total.cal, 17);
assert.ok(bad.items.every(i => !('sheet' in i)));

// the judge cannot change or drop a sheet row
const draft = apply({ items: [m('ahi-tuna', 2)], total: {} });
assert.equal(rec({ items: [{ ...draft.items[0], cal: 226 }], total: { cal: 226 } }, draft).total.cal, 244);
eq(macros(rec({ items: [{ name: 'tuna', cal: 226 }], total: { cal: 226 } }, draft).total), macros(draft.total));
assert.equal(rec({ items: [{ ...draft.items[0], multiple: 3 }], total: {} }, draft).total.cal, 244);

// override rows at 1x
const one = id => macros(apply({ items: [m(id, 1)], total: {} }).total);
eq(one('ahi-tuna'), { cal: 122, fat: 2, satfat: 0, carb: 0, fiber: 0, pro: 19.5 });
eq(one('salmon'), { cal: 232, fat: 30, satfat: 8, carb: 0, fiber: 0, pro: 17.3 });

// Fogo_de_Chao_Nutrition2.xlsx, Meal Tracker!F22: calories only, locked to the sheet
const f = (id, multiple, pro = 10, carb = 5, fat = 5) => ({ name: id, sheet: 'fogo:' + id, multiple, cal: 1, pro, carb, fat, satfat: 1, fiber: 1 });
const rodizio = { items: [f('tri-bean-salada', 2), f('charred-corn-est', 1), f('imported-salami', 0.5), f('prosciutto', 1),
  f('fresh-mozzarella-cheese', 1), f('pao-de-queijo-bread', 1.5), f('picanha-with-garlic', 4), f('cordeiro-lamb-t-bone-chop', 2),
  f('frango-chicken-legs-chimichurri-marinade', 2), f('frango-chicken-breast-chimichurri-marinade', 1), f('filet-mignon-beef-tenderloin', 2),
  f('ribeye-5oz-est', 1), f('chimichurri-sauce', 0.1), f('malagueta-honey', 0.1), f('mint-jelly', 0.1), f('mintchurri-sauce', 0.1),
  f('quinoa-tabouleh', 1.5), f('horseradish-sauce', 1), f('cucumbers', 1)], total: {} };
assert.equal(apply(rodizio).total.cal, 2792);

// the model's macros keep their ratio and are scaled to the sheet calories
const pic = apply({ items: [f('picanha-with-garlic', 4, 40, 0, 20)], total: {} }).items[0];
eq(macros(pic), { cal: 520, pro: 61.2, carb: 0, fat: 30.6, satfat: 1.5, fiber: 1.5 });
assert.ok(pic.name.includes('macros est.'));
eq(macros(apply({ items: [f('imported-hearts-of-palm', 1)], total: {} }).total), { cal: 0, fat: 0, satfat: 0, carb: 0, fiber: 0, pro: 0 });
assert.equal(apply({ items: [{ ...f('alcatra-top-sirloin', 0), grams: 1.6 * 28.35 }], total: {} }).total.cal, 120);

// Five Guys guide (Sept 2026): cheeseburger = bun + 2 patties + 2 cheese (984, the guide's ~980), plus regular fries
const g5 = (id, multiple) => ({ name: id, sheet: 'fiveguys:' + id, multiple, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
eq(macros(apply({ items: [g5('hamburger-bun', 1), g5('hamburger-patty', 2), g5('cheese-1-slice', 2), g5('regular-five-guys-style', 1)], total: {} }).total),
  { cal: 1937, fat: 95, satfat: 33, carb: 168, fiber: 16, pro: 60 });
// supplier rows merged conservatively: bacon S 70 cal/5 g protein, D 73/6 -> 73 cal, 5 g protein
eq(macros(apply({ items: [g5('bacon-2-pieces', 1)], total: {} }).total), { cal: 73, fat: 6, satfat: 2, carb: 0, fiber: 0, pro: 5 });

assert.ok(!SHEET_RULES.includes('${') && SHEET_RULES.includes('poke:strawberry-mochi|') && SHEET_RULES.includes('halal:jalapenos|') && SHEET_RULES.includes('fogo:mintchurri-sauce|') && SHEET_RULES.includes('fiveguys:lemons-1-slice|'));
console.log('restaurant sheets: all checks passed');
