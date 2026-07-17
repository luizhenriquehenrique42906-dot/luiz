import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
  const response = await ai.models.generateImages({
    model: 'imagen-3.0-generate-001',
    prompt: "a cat",
    config: {
      numberOfImages: 1,
      aspectRatio: "1:1",
      outputMimeType: "image/jpeg"
    }
  });
  const bytes = response.generatedImages[0].image.imageBytes;
  console.log(typeof bytes, ArrayBuffer.isView(bytes), Buffer.isBuffer(bytes));
  console.log(bytes.substring ? "isString" : "isBuffer", bytes.substring ? bytes.substring(0, 50) : bytes.slice(0, 50));
}
run().catch(console.error);
