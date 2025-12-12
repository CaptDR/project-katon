import { GoogleGenAI } from "@google/genai";

// Ensure you have EXPO_PUBLIC_GEMINI_API_KEY in your .env or replace directly
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "AIzaSyAbQQGQltPXxfMsg31AHBCqHJZUMM0SI8I";

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Analyzes waste image using Gemini 2.5 Flash
 * @param {string} base64Image - Raw Base64 string (without data:image/...)
 * @returns {Promise<Object>} - { type, danger_level, description }
 */
export const analyzeWaste = async (base64Image) => {
  try {
    const model = "gemini-2.5-flash";
    const prompt = `
      Analyze this image of waste. Return ONLY a valid JSON object (no markdown formatting) with these fields:
      - type: (String) e.g., "Plastic", "Organic", "Metal", "Glass", "E-Waste", "Hazardous".
      - danger_level: (String) "Low", "Medium", "High".
      - description: (String) Short description in Indonesian (max 10 words).
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    const text = response.text;
    // Clean up if model returns code blocks
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Gemini Error:", error);
    // Fallback if AI fails
    return {
      type: "Unknown",
      danger_level: "Low",
      description: "Gagal menganalisa otomatis",
    };
  }
};