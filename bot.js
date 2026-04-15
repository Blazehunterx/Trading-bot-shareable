import fs from 'fs';
import 'dotenv/config';
import ccxt from 'ccxt';
import { AgenticCouncil } from './agent_council.js';
import { CONFIG } from './config.js'; // The Safety Hub

const kf = new ccxt.krakenfutures({ 
    apiKey: process.env.KRAKEN_API_KEY, 
    secret: process.env.KRAKEN_API_SECRET, 
    timeout: 20000 
});
const council = new AgenticCouncil();
let lastPulse = Date.now();

function log(msg) { 
    const ts = "[" + new Date().toLocaleString() + "] ";
    fs.appendFileSync('./trade_activity.log', ts + msg + "\n");
    console.log(ts + msg);
}

async function runSovereign() {
    lastPulse = Date.now();
    try {
        let pos = []; try { pos = JSON.parse(fs.readFileSync("./positions.json", "utf8")); } catch(e) { pos = []; }
        const kBal = await kf.fetchBalance();
        const eq = kBal.info?.accounts?.flex?.marginEquity || 0;
        console.log(`--- SOVEREIGN-X PULSE | Equity: $${parseFloat(eq).toFixed(2)} | Active: ${pos.length} ---`);

        // --- SHIELD LOOP (Profit Lock & Stop Loss) ---
        for (let i = pos.length - 1; i >= 0; i--) {
            const p = pos[i];
            const tickers = await kf.fetchTickers([p.symbol]);
            const lp = tickers[p.symbol].last;
            const pnl = (p.side === "buy" ? (lp - p.entry)/p.entry : (p.entry - lp)/p.entry);
            
            if (pnl > 0.02 && !p.aegis) { // 2% Profit Lock
                p.sl = p.entry * (p.side === "buy" ? 1.01 : 0.99); 
                p.aegis = true; 
                log("🛡️ PROFIT SHIELD ACTIVE: " + p.symbol); 
            }
            
            const stopTriggered = (p.side === "buy" && lp <= p.sl) || (p.side === "sell" && lp >= p.sl);
            if (stopTriggered) {
                log("⚡ EXITING: " + p.symbol + " | PNL: " + (pnl*100).toFixed(2) + "%");
                await kf.createOrder(p.symbol, "market", p.side === "buy" ? "sell" : "buy", p.amount, undefined, { "reduceOnly": true });
                pos.splice(i, 1);
            }
        }
        fs.writeFileSync("./positions.json", JSON.stringify(pos));

        // --- STRIKE LOOP (Analysis & Entry) ---
        const tickers = await kf.fetchTickers(CONFIG.SYMBOLS);
        for (const sym of CONFIG.SYMBOLS) {
            if (!tickers[sym] || pos.find(p => p.symbol === sym)) continue;
            const lp = tickers[sym].last;
            
            const h1 = await kf.fetchOHLCV(sym, "1m", undefined, 2);
            if (!h1 || h1.length < 2) continue;
            const mom1 = (lp - h1[0][4]) / h1[0][4];

            if (Math.abs(mom1) >= CONFIG.MOMENTUM_THRESHOLD && pos.length < CONFIG.MAX_SLOTS) { 
                log(`📡 RESEARCHING BREAKOUT: ${sym} (${(mom1*100).toFixed(2)}%)`);
                const verdict = await council.getVerdict(sym, lp, `Breakout momentum detected: ${(mom1*100).toFixed(2)}%`);
                if (verdict.verdict === "STRIKE") {
                    await executeStrike(sym, mom1 > 0 ? "buy" : "sell", eq, lp, pos);
                }
            }
        }
    } catch (e) { console.log("SOVEREIGN_ERR: " + e.message); }
}

async function executeStrike(sym, side, eq, lastPrice, pos) {
    try {
        const amt = parseFloat(kf.amountToPrecision(sym, (((eq * 0.95) / CONFIG.MAX_SLOTS) / lastPrice))); 
        log(`🦅 STRIKING: [${side.toUpperCase()}] ${sym} | Leverage: ${CONFIG.LEVERAGE}x`);
        await kf.createOrder(sym, "market", side, amt, undefined, { "leverage": CONFIG.LEVERAGE });
        pos.push({ symbol: sym, side, amount: amt, entry: lastPrice, sl: side === "buy" ? lastPrice * 0.96 : lastPrice * 1.04, aegis: false });
        fs.writeFileSync("./positions.json", JSON.stringify(pos));
    } catch (err) { log("STRIKE_ERR: " + err.message); }
}

setInterval(() => { if (Date.now() - lastPulse > 600000) process.exit(1); }, 60000);
setInterval(runSovereign, 60000);
runSovereign();
