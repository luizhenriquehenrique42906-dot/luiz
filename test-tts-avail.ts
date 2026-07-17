import { GoogleGenAI, Modality } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: 'Diga: Olá, eu sou a voz do Gemini.' }] }],
      config: {
        responseModalities: [Modality.AUDIO], 
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Aoede' },
            },
        },
      },
    });
    console.log("Success with tts-preview! Audio length:", response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data?.length);
  } catch(e: any) {
    console.error("Error with tts-preview:", e.message);
  }
}
run();
