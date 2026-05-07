import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function explainFraud(transaction: any) {
  const model = "gemini-3-flash-preview";
  const prompt = `
    Analyze the following financial transaction and explain why it might be considered fraudulent.
    Transaction Details:
    - Amount: ${transaction.amount}
    - Merchant: ${transaction.merchant}
    - Location: ${transaction.location}
    - Time: ${transaction.timestamp}
    - Risk Score: ${transaction.riskScore}
    - Previous patterns: ${transaction.pattern || 'None provided'}

    Provide a concise, professional explanation for a fraud detection dashboard.
    Focus on specific indicators like unusual amounts, unfamiliar locations, or high velocity if applicable.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "AI explanation unavailable at this time.";
  }
}

export async function classifyTransaction(transaction: any) {
  const model = "gemini-3-flash-preview";
  const prompt = `
    Classify this financial transaction as 'genuine', 'suspicious', or 'fraudulent'.
    Transaction Details:
    - Amount: ${transaction.amount}
    - Merchant: ${transaction.merchant}
    - Location: ${transaction.location}
    - Time: ${transaction.timestamp}

    Respond ONLY with a JSON object containing:
    {
      "status": "genuine" | "suspicious" | "fraudulent",
      "riskScore": number (0-100),
      "reason": "brief reason"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Classification Error:", error);
    return { status: "suspicious", riskScore: 50, reason: "Model error, flagged for manual review" };
  }
}
