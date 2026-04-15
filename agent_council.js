import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.AGENT_LLM_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

export class AgenticCouncil {
    async getVerdict(symbol, price, reason) {
        try {
            const prompt = `Symbol: ${symbol} @ Price: ${price}. 
            Market Context: ${reason}.
            MISSION: Identify high-probability breakout momentum. Avoid fakeouts.
            FORMAT: FINAL_VERDICT:STRIKE or FINAL_VERDICT:SKIP plus a 1-sentence rationale.`;
            
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            
            const verdict = text.includes("STRIKE") ? "STRIKE" : "SKIP";
            const rationale = text.split("FINAL_VERDICT:")[1]?.trim() || "Strategy confirmed.";
            
            return { verdict, rationale };
        } catch (e) {
            return { verdict: "SKIP", rationale: "Safety lock engaged." };
        }
    }
}
