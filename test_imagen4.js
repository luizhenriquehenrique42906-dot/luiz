import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  try {
    const res = await ai.models.generateImages({
      model: 'imagen-4.0-ultra-generate-001',
      prompt: "a beautiful cyberpunk cat",
      config: {
        numberOfImages: 1,
        aspectRatio: "1:1",
        outputMimeType: "image/jpeg"
      }
    });
    console.log("imagen-4.0-ultra-generate-001 SUCCESS!", res.generatedImages[0]?.image?.imageBytes?.substring(0, 20));
  } catch(e) {
    console.log("imagen-4.0-ultra-generate-001 FAILED:", e.message);
  }
}
run();
