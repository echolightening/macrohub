// node tools/test_restaurant_sheets.mjs — expected totals come from the operator's own xlsx files.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('// ── Restaurant sheets');
const end = html.indexOf('const PROMPT_BASE');
assert.ok(start > 0 && end > start);
const ctx = {};
vm.runInNewContext(html.slice(start, end) + '\nObject.assign(this,{SHEET_INDEX_ALL:()=>SHEET_INDEX,applyRestaurantSheets,reconcileSheetJudge,SHEET_INDEX,SHEET_RULES,sheetRulesFor});', ctx);
const { SHEET_INDEX_ALL, applyRestaurantSheets: apply, reconcileSheetJudge: rec, SHEET_RULES, sheetRulesFor } = ctx;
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

// Chipotle US nutrition facts (OCT-2024-US-CK), operator meal 2026-12-10: 300 g chicken, 150 g guacamole,
// 150 g brown rice, 50 g black beans, 4 fl oz green salsa (as 2 servings) — hand-computed from the PDF.
const c = (id, o) => ({ name: id, sheet: 'chipotle:' + id, ...o, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
eq(macros(apply({ items: [c('chicken', { grams: 300 }), c('guacamole', { grams: 150 }), c('brown-rice', { grams: 150 }),
  c('black-beans', { grams: 50 }), c('tomatillo-green-chili-salsa', { multiple: 2 })], total: {} }).total),
  { cal: 1145.5, fat: 56.2, satfat: 12.6, carb: 75.9, fiber: 13.7, pro: 96.1 });
// 4 fl oz given as grams gives the same salsa numbers; a tortilla ignores grams (no gram base) and keeps the estimate
assert.equal(apply({ items: [c('tomatillo-green-chili-salsa', { grams: 4 * 29.57 })], total: {} }).total.cal, 30);
assert.equal(apply({ items: [c('flour-tortilla-burrito', { multiple: 1 })], total: {} }).total.cal, 320);
assert.ok(!('sheet' in apply({ items: [{ ...c('flour-tortilla-burrito', { grams: 110 }), cal: 300 }], total: {} }).items[0]));

// only the named restaurants' tables are sent; photo-only meals get all; unnamed text gets none
const rules = sheetRulesFor('Chipotle bowl: chicken, rice', false);
assert.ok(rules.includes('chipotle:chicken|') && !rules.includes('poke:white-rice|') && !rules.includes('halal:chicken|') && !rules.includes('fiveguys:hamburger-patty|') && !rules.includes('fogo:picanha'));
assert.ok(!sheetRulesFor('2 eggs and toast', true).includes('chipotle:chicken|'));
assert.ok(sheetRulesFor('', true).includes('poke:white-rice|') && sheetRulesFor('', true).includes('chipotle:chicken|'));
assert.ok(sheetRulesFor('Halal Guys platter and Five Guys fries', false).includes('halal:chicken|') && sheetRulesFor('Halal Guys platter and Five Guys fries', false).includes('fiveguys:hamburger-patty|'));
assert.ok(sheetRulesFor('Chipotle bowl', false).length < SHEET_RULES.length / 2);
assert.ok(sheetRulesFor('chipolte bowl', false).includes('chipotle:chicken|') && !sheetRulesFor('turkey sandwich', true).includes('RESTAURANT SHEETS: for exactly'));

assert.ok(!SHEET_RULES.includes('${') && SHEET_RULES.includes('poke:strawberry-mochi|') && SHEET_RULES.includes('halal:jalapenos|') && SHEET_RULES.includes('fogo:mintchurri-sauce|') && SHEET_RULES.includes('fiveguys:lemons-1-slice|') && SHEET_RULES.includes('chipotle:chipotle-honey-vinaigrette|'));

// Subway U.S. Nutrition Information Oct 2026 (BREADS & INGREDIENTS), operator meal 2026-12-16:
// 6" Hearty Multigrain + double Sweet Onion Teriyaki chicken + spinach, tomatoes, cucumbers.
const sw = (id, multiple) => ({ name: id, sheet: 'subway:' + id, multiple, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
const sub = { items: [sw('hearty-multigrain-6', 1), sw('chicken-teriyaki', 2), sw('spinach', 1), sw('tomatoes', 1), sw('cucumbers', 1)], total: { cal: 1 } };
eq(macros(apply(sub).total), { cal: 425, fat: 7, satfat: 2, carb: 56, fiber: 3, pro: 41 });
const srules = sheetRulesFor('Subway 6 inch multigrain double chicken teriyaki', false);
assert.ok(srules.includes('subway:chicken-teriyaki|') && srules.includes('ALWAYS build the order from its components') && !srules.includes('chipotle:chicken|'));
assert.ok(!srules.includes('${') && srules.includes('6" serving') && srules.includes('double meat on a footlong or 12" wrap = 4'));
const both = sheetRulesFor('Subway footlong with Baja Chipotle sauce', false);
assert.ok(both.includes('subway:baja-chipotle|') && both.includes('is NOT the restaurant'));
assert.equal(Object.keys(SHEET_INDEX_ALL()).filter(k => k.startsWith('subway:')).length, 60);
// Operator Excel method, 2026-12-18: second weight for protein+fiber (protein_grams). Halal Guys meal:
// gyro 125/123, chicken 200/192, rice 150/140, tomatoes 80/76, 4 hot sauce packets (sheet row 7 g each).
const hp = (id, grams, pg) => ({ ...h(id, grams), protein_grams: pg });
const pf = apply({ items: [hp('beef-gyro', 125, 123), hp('chicken', 200, 192), hp('rice', 150, 140), hp('tomatoes', 80, 76), h('hot-sauce', 28)], total: {} });
eq(macros(pf.total), { cal: 1119, fat: 35, satfat: 13, carb: 91, fiber: 5, pro: 58 });
assert.ok(pf.items[1].name.includes('P/fiber 192g'));
// without protein_grams, protein falls back to grams (old behaviour)
assert.equal(apply({ items: [h('chicken', 200)], total: {} }).total.pro, 38);
// judge changing protein_grams is rejected
const dj = { items: [hp('chicken', 200, 192)], total: {} };
assert.deepEqual(rec({ items: [hp('chicken', 200, 150)], total: {} }, dj), dj);
assert.ok(SHEET_RULES.includes('protein_grams') && SHEET_RULES.indexOf('protein_grams') > SHEET_RULES.indexOf('use the listed serving') && SHEET_RULES.includes('means HOT SAUCE'));
// ignored when implausible, on multiple-based rows, and stripped on invalid items
assert.equal(apply({ items: [hp('chicken', 200, 20)], total: {} }).total.pro, 38);
assert.equal(apply({ items: [{ ...m('shrimp', 1), protein_grams: 50 }], total: {} }).total.cal, apply({ items: [m('shrimp', 1)], total: {} }).total.cal);
assert.ok(!('protein_grams' in apply({ items: [{ name: 'X', sheet: 'halal:nope', grams: 100, protein_grams: 90, cal: 9 }], total: {} }).items[0]));

// Einstein Bros. (guide 2/26/2025), operator order 2026-12-20: honey whole wheat bagel + strawberry shmear, and a honey whole
// wheat thin with egg, cheddar and turkey sausage.
const x = (id, multiple) => ({ name: id, sheet: id, multiple, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 1, fiber: 1 });
const tot = (...i) => macros(apply({ items: i, total: {} }).total);
eq(tot(x('einstein:honey-whole-wheat-bagel', 1), x('einstein:strawberry-reduced-fat-shmear-1-2-oz', 1), x('einstein:honey-whole-wheat-thin', 1),
  x('einstein:1-cage-free-egg', 1), x('einstein:cheddar-1-slice', 1), x('einstein:turkey-sausage-patty-1-patty', 1)),
  { cal: 830, fat: 32, satfat: 12, carb: 98, fiber: 11, pro: 38 });
eq(tot(x('einstein:latte-iced-24-oz', 1)), { cal: 140, fat: 5, satfat: 3.5, carb: 13, fiber: 0, pro: 12 });
eq(tot(x('einstein:hot-chocolate-20-oz', 1)), { cal: 490, fat: 12, satfat: 8, carb: 82, fiber: 3, pro: 18 });
// AMC, operator 2026-12-19: 2 a la carte sliders
eq(tot(x('amc:cheeseburger-slider', 2)), { cal: 600, fat: 38, satfat: 14, carb: 38, fiber: 0, pro: 22 });
eq(tot(x('amc:plain-popcorn-no-butter-95-fl-oz-regular', 1)), { cal: 550, fat: 24, satfat: 2, carb: 74, fiber: 14, pro: 12 });
// Rosati's, operator worksheet 2026-11-17: 4 slices of a 20-slice 16" thin crust with sausage + pepperoni
eq(tot(x('rosatis:cheese-pizza-slice-16-in-thin-crust', 4), x('rosatis:16in-topping-italian-sausage', 0.2), x('rosatis:16in-topping-pepperoni', 0.2)),
  { cal: 826, fat: 61.6, satfat: 28.8, carb: 24.8, fiber: 0, pro: 47.4 });
const count = k => Object.keys(SHEET_INDEX_ALL()).filter(i => i.startsWith(k + ':')).length;
eq([count('einstein'), count('amc'), count('rosatis')], [167, 67, 380]);
for (const [i, r] of Object.entries(SHEET_INDEX_ALL())) for (const v of Object.values(r.macros)) assert.ok((i.startsWith('olive:') && v === null) || (Number.isFinite(v) && v >= 0), i);
// each is sent only when named; Rosati's never goes with photo-only meals unless a follow-up names it
const only = (text, yes) => { const r = sheetRulesFor(text, false); for (const k of ['einstein', 'amc', 'rosatis', 'daves', 'olive', 'rainbow', 'subway', 'chipotle']) assert.equal(r.includes('\n' + k + ':'), k === yes, text + ' ' + k); assert.ok(!r.includes('undefined') && !r.includes('null')); };
only('Einstein Bros honey whole wheat bagel', 'einstein'); only('AMC sliders', 'amc'); only('Einsteins bagels', 'einstein'); only("Rosati's 16 inch thin crust", 'rosatis'); only('Rosati’s pizza', 'rosatis');
only('everything bagel with cream cheese', null); only('camcorder snack', null);
assert.ok(sheetRulesFor('', true).includes('einstein:plain-bagel|') && sheetRulesFor('', true).includes('amc:waffle-fries|') && !sheetRulesFor('', true).includes('rosatis:'));
assert.ok(sheetRulesFor('', true, "this was Rosati's").includes('rosatis:'));
// follow-ups accumulate: run the app's own two lines over two follow-ups to a photo-only meal; the table must survive the second
const acc = html.match(/  _runFollowupText = \(_runFollowupText[^\n]*\n  PROMPT_SYSTEM = [^\n]*/)[0];
const fu = new Function('sheetRulesFor', `let _runFollowupText='', PROMPT_SYSTEM='', PROMPT_BASE='', mealText='', photos=[1]; return text => { ${acc}\n return PROMPT_SYSTEM; }`)(sheetRulesFor);
assert.ok(fu("this was Rosati's").includes('rosatis:') && fu('I had 4 slices').includes('rosatis:'));
assert.ok(/_runFollowupText = '';\n  _runMealText = meal;/.test(html));
// Dave's official chart 3/16/26; Rainbow Cone scoops add up to the book's own printed totals; Olive keeps the model's satfat/fiber
eq(tot(x('daves:3-1-tender-1-slider-fries-mild-to-reaper', 1), x('daves:ranch-dipper-cup-1-5-oz', 1)), { cal: 1690, fat: 100, satfat: 18, carb: 133, fiber: 3, pro: 62 });
eq(tot(x('daves:hot-mozz-1-piece-no-spice-lite-mild', 1)), { cal: 570, fat: 46, satfat: 9, carb: 28, fiber: 0, pro: 7 }); // fiber cell blank in the chart
eq(tot(x('rainbow:big-muddy-scoop', 3), x('rainbow:cake-cone', 1)), { cal: 1092, fat: 45, satfat: 30, carb: 163, fiber: 3, pro: 1 }); // book: 1093 / 45 / 29 / 162 / 4 / 1
eq(tot(x('rainbow:rainbow-cone-original', 1)), { cal: 500, fat: 21, satfat: 12, carb: 72, fiber: 1, pro: 4 });
const ol = apply({ items: [{ name: 'x', sheet: 'olive:chicken-shawarma', grams: 282, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 6, fiber: 0.5 }], total: {} });
eq(macros(ol.total), { cal: 480, fat: 26, satfat: 6, carb: 0, fiber: 0.5, pro: 52 });
assert.ok(ol.items[0].name.includes('sat fat/fiber est.'));
// a second protein/fiber weight works on an Olive row, and a weight on a per-serving row falls back to the estimate
eq(macros(apply({ items: [{ name: 'x', sheet: 'olive:chicken-shawarma', grams: 141, protein_grams: 282, cal: 1, pro: 1, carb: 1, fat: 1, satfat: 3, fiber: 1 }], total: {} }).total), { cal: 240, fat: 13, satfat: 3, carb: 0, fiber: 1, pro: 52 });
assert.ok(!('sheet' in apply({ items: [{ name: 'x', sheet: 'olive:meatball-side', grams: 150, cal: 300 }], total: {} }).items[0]));
eq([count('daves'), count('olive'), count('rainbow')], [83, 46, 107]);
only("Dave's Hot Chicken #3 medium", 'daves'); only('Dave’s hot chicken tenders', 'daves'); only('Olive Mediterranean Grill lamb plate', 'olive'); only('Rainbow Cone, 2 scoops', 'rainbow');
only("Dave's bagels", null); only("Dave's hot dogs", null); only('Mediterranean salad with olive oil', null); only('rainbow sherbet', null);
for (const k of ['rosatis:', 'daves:', 'olive:', 'rainbow:']) assert.ok(!sheetRulesFor('', true).includes('\n' + k));
console.log('restaurant sheets: all checks passed');
