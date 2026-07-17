import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  const models = ['gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-2.5-flash-image'];
  for (const model of models) {
    try {
      console.log(`Testing ${model}...`);
      const interaction = await ai.interactions.create({
        model: model,
        input: "a beautiful cyberpunk cat",
        response_modalities: ['image', 'text'],
        generation_config: { image_config: { aspect_ratio: "1:1" } }
      });
      console.log(`${model} SUCCESS!`);
      return;
    } catch(e) {
      console.log(`${model} FAILED:`, e.message);
    }
  }
}
run();
