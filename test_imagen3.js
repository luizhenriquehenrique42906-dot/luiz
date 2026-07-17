import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  try {
    console.log("Testing generateImages with imagen-3.0-generate-002...");
    const res = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: "a beautiful sunset over a lake",
      config: {
        numberOfImages: 1,
        aspectRatio: "1:1"
      }
    });
    console.log("imagen-3.0-generate-002 generateImages SUCCESS!");
    console.log("Image data length:", res.generatedImages[0]?.image?.imageBytes?.length);
  } catch(e) {
    console.log("imagen-3.0-generate-002 generateImages FAILED:", e.message);
  }
}
run();
