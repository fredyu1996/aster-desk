// Relative-strength board (Dec 3): rsMode on for every account since Fred's "2" (migration rs1203); the score, the board and the side each account may take.
// Run: node tests/smc-rs.mjs   (after python3 build.py)
import fs from 'node:fs'; import vm from 'node:vm';
const CORE = fs.readFileSync(new URL('../bot/core.js', import.meta.url), 'utf8');
let fails = 0;
const check = (ok, name, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got))); if (!ok) fails++; };
const store = {};
const ctx = vm.createContext({console, Date, Math, JSON, Intl, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }}, document: {querySelector: () => null, getElementById: () => null}, window: {}, setTimeout, clearTimeout});
vm.runInContext(CORE, ctx);
const X = c => vm.runInContext(c, ctx);
for (const [a, n] of [['SM', 'SMC Trader'], ['SB', 'SMC Big'], ['SE', 'SMC BTC/ETH'], ['SP', 'SMC Pattern']]) check(X(`smWith(${a}, () => SM.cfg.rsMode)`) === 1, n + ': rsMode 1 (live)', X(`smWith(${a}, () => SM.cfg.rsMode)`));
// synthetic 1h bars: 30 closed bars ending at hour h-1h; BTC flat, UP rises 1%/h, DN falls 1%/h, FLAT flat, NEW only 10 bars
const H = 3600e3, h = Date.UTC(2026, 11, 3, 12), mk = (k, n = 30) => Array.from({length: n}, (_, i) => { const t = h - (n - i) * H, c = 100 * Math.pow(1 + k, i + 1); return [t, c / (1 + k), c, c, c, 1e6]; });
ctx.__B = {BTCUSDT: mk(0), UPUSDT: mk(0.01), DNUSDT: mk(-0.01), FLATUSDT: mk(0), NEWUSDT: mk(0.02, 10), ETHUSDT: mk(0.002)};
ctx.__B.UPUSDT.push([h, 1, 1, 1, 999, 1]);   // a forming bar must be ignored
X(`var B1 = rsCompute(s => __B[s], ${h + 60e3}, ['UPUSDT', 'DNUSDT', 'FLATUSDT', 'NEWUSDT'], ['ETHUSDT', 'BTCUSDT'], 10)`);
check(X('JSON.stringify(B1.strong)') === '["UPUSDT"]' && X('JSON.stringify(B1.weak)') === '["DNUSDT"]', 'board: rising coin strong, falling coin weak, flat on neither', X('[B1.strong, B1.weak]'));
check(X('!B1.rows.NEWUSDT && !B1.rows.BTCUSDT && B1.n === 3'), 'board: fewer than 25 closed bars or the benchmark itself are not scored', X('Object.keys(B1.rows)'));
check(Math.abs(X('B1.rows.UPUSDT.ex[0]') - 1) < 0.01, 'board: forming bar ignored (1h excess = +1%)', X('B1.rows.UPUSDT.ex'));
check(X('B1.rows.ETHUSDT.sc > 0'), 'board: ETH beating flat BTC scores > 0', X('B1.rows.ETHUSDT'));
check(X(`rsCompute(s => s === 'BTCUSDT' ? null : __B[s], ${h + 60e3}, ['UPUSDT'], [], 10).err`) === 'no closed BTC 1h bars for this hour', 'board: no BTC, no board');
// sides with rsMode on: SMC Trader / Pattern only the board; SMC Big / BTC-ETH by the sign, BTC both sides
X('RSB = B1; SM.cfg.rsMode = 1;');
check(X("[rsSide('UPUSDT'), rsSide('DNUSDT'), rsSide('FLATUSDT')].join()") === 'L,S,', 'SMC Trader: strong L, weak S, off-board none', X("[rsSide('UPUSDT'), rsSide('DNUSDT'), rsSide('FLATUSDT')]"));
check(X("smWith(SP, () => rsSide('DNUSDT'))") === 'S', 'SMC Pattern: weak coin shorts only');
check(X("smWith(SE, () => [rsSide('ETHUSDT'), rsSide('BTCUSDT')].join())") === 'L,', 'SMC BTC/ETH: ETH beating BTC longs only, BTC both sides', X("smWith(SE, () => [rsSide('ETHUSDT'), rsSide('BTCUSDT')])"));
check(X("smWith(SB, () => rsSide('DNUSDT'))") === 'S', 'SMC Big: lagging coin shorts only');
check(X("SM.cfg.rsMode = 1; var c1 = smCoins(); c1.includes('UPUSDT') && c1.includes('DNUSDT') && !c1.includes('FLATUSDT')"), 'SMC Trader coins = the board when rsMode is on', X('c1'));
X('SM.cfg.rsMode = 0;');
check(X("rsSide('FLATUSDT')") === '', 'rsMode 0: no side rule');
if (fails) { console.log(fails + ' FAIL'); process.exit(1); } else console.log('relative strength: all ok');
