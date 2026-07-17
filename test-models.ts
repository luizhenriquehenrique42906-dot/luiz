import { GoogleGenAI, Modality } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function testModel(modelName: string) {
  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: [{ text: 'Diga olá brevemente em português' }] }],
      config: {
        responseModalities: [Modality.AUDIO], 
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Aoede' },
            },
        },
      },
    });
    console.log(`Success with ${modelName}`);
    return true;
  } catch(e: any) {
    console.error(`Error with ${modelName}:`, e.message);
    return false;
  }
}

async function run() {
  await testModel("gemini-3.1-flash-lite");
  await testModel("gemini-3.5-flash");
}
run();
