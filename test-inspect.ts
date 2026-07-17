import { GoogleGenAI, Modality } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: [{ parts: [{ text: 'Diga: Olá, eu sou a voz do Gemini Advanced.' }] }],
      config: {
        responseModalities: [Modality.AUDIO], 
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Aoede' },
            },
        },
      },
    });
    console.log("Response structure:", JSON.stringify(response, null, 2));
  } catch(e: any) {
    console.error("Error:", e.message);
  }
}
run();
