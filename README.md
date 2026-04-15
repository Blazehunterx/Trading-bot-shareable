# 🔱 Sovereign-X : Founder's Pass Edition

Welcome to the **Sovereign-X** engine. You are now running an institutional-grade, agentic trading desk. This bot doesn't just trade on math; it uses an **AI Agentic Council** to debate market momentum before striking.

## 🚀 Quick Start (GCP / Ubuntu VM)

### 1. Prerequisites
Ensure you have Node.js and PM2 installed on your server:
```bash
sudo apt update
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install pm2 -g
```

### 2. Installation
1.  Clone/Copy this folder to your VM.
2.  Install dependencies:
    ```bash
    npm install ccxt dotenv @google/generative-ai
    ```

### 3. Configuration
Rename `template.env` to `.env` and enter your credentials:
- `KRAKEN_API_KEY`: Your Kraken Futures key.
- `AGENT_LLM_KEY`: Your Google Gemini API key.

### 4. Adjust Your Risk
Open `config.js` to set your leverage and symbol list. 
*Default: 10x leverage | 3 slots.*

### 5. Launch
```bash
pm2 start bot.js --name Sovereign-X
```

## 🛡️ The Shield System
The bot is equipped with a **Shield & Strike** architecture:
- **Flash-Strike**: Bypasses the Council for instant entry on 1.5% "God Candles."
- **Aegis Shield**: Automatically locks in profit at 2% and cuts losses at 4%.

---

**⚠️ DISCLAIMER**: This is a high-performance trading tool. Use at your own risk. Past performance does not guarantee future results. 🛡️🏹
