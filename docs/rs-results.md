# Relative-strength board for the SMC accounts (Dec 3, report only)

Fred: "我想所有SMC agents 都跟relative strength 既榜係做trade, 唔係跟gainer loser去做, relative strength 強既就做Long, 弱既就short".
His choices: RS vs BTC over several timeframes; SMC Big and SMC BTC/ETH keep their coins and get the RS direction; board = strongest 10 +
weakest 10; backtest first, switch on only after he has seen it.

## How it works (`src/smc.js`, comment above `rsCompute`)
- Score from **closed** 1h bars only (changes once an hour, the same live and in the backtest): the coin's return minus BTC's over 1 h, 4 h
  and 24 h, each divided by √hours, averaged. Subtracting BTC does not change the order of the board; it decides the sign (score > 0 = beating BTC).
- Board: candidates = the desk's small caps (`S.eligible`) with 24h volume ≥ `CFG.trkMinVol` ($300K). Strong = top `rsN` (10) with score > 0,
  weak = bottom 10 with score < 0.
- `SM.cfg.rsMode` 1 (SB / SE / SP inherit it): SMC Trader and SMC Pattern trade only the board (strong → longs only, weak → shorts only);
  SMC Big and SMC BTC/ETH keep their coins, score > 0 → longs only, < 0 → shorts only, BTC (the benchmark) both sides. **Live: 1 since Dec 3** (Fred).
- GainerLoser panel (key 1) → **Relative strength** tab shows the board every hour, whatever the switch. The cloud log prints it each run.
- Tests: `tests/smc-rs.mjs` (in `npm test`). Backtest tools: `tools/smc-rs-test.mjs` (small / big / BTC-ETH), `tools/smc-sp-test.mjs` variant `rs`.

## Results (window to 2026-12-03 17:00 UTC, Reviewer rules from the state file; rs0 = base trade for trade in all three sets)

| Set | Base (live rules) | rsMode 1 | Half 1 base → RS | Half 2 base → RS |
|---|---|---|---|---|
| Small caps 21 d (SMC Trader) | 27 trades, −2.0R | 22 trades, −6.4R | −1.0 → −2.3 | −1.0 → −4.1 |
| Big caps 21 d (SMC Big) | 65 trades, −4.3R | 47 trades, −5.0R | −4.2 → −2.9 | −0.1 → −2.1 |
| BTC/ETH 365 d (SMC BTC/ETH) | 125 trades, +12.6R | 106 trades, +11.7R | +13.5 → +14.5 | −0.9 → −2.9 |
| SMC Pattern 21 d | 6 trades, −1.3R | 3 trades, −0.3R | +0.4 → −0.3 | −1.6 → 0.0 |

- Small caps: RS longs (coins beating BTC) 10 trades −4.7R; RS shorts 12 trades −1.7R (base shorts 12 trades −2.6R). Same lesson as Nov 19:
  SMC longs on coins already up on the day do badly.
- Fewer trades in every set (−15% to −50%), the opposite of what Fred asked for on Nov 28 (more trades for the Reviewer and the Time Machine).
- No set is better in both halves.

## Decision
Fred, Dec 3: "2" (switch it on anyway, to collect live data). `rsMode 1` on every SMC account via migration `rs1203`; the GainerLoser
agent is now **RelStrength** (key 1), its first tab the board. The cloud loads the board coins in full each run and saves `cloud.rs`
(hour, strong, weak). Backtests: `simulate` scores the hour itself when `u.rs` is missing (the nightly year run). Tests that are about
other logic (`smc-sweep`, `smc-sp` pick) set rsMode 0. Compare live with this backtest after ~20 trades per account.
