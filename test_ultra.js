import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3-pro-image',
      input: "a beautiful cyberpunk cat",
      response_modalities: ['image', 'text'],
      generation_config: {
        image_config: { aspect_ratio: "1:1" }
      }
    });
    console.log("gemini-3-pro-image SUCCESS!");
  } catch(e) {
    console.log("gemini-3-pro-image FAILED:", e.message);
  }
}
run();
