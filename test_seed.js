import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-image',
      input: "a cat",
      response_modalities: ['image', 'text'],
      generation_config: {
        seed: 42,
        image_config: {
          aspect_ratio: "1:1",
        }
      }
    });
    console.log("Success! Seed supported.");
  } catch (e) {
    console.error(e);
  }
}
run();
