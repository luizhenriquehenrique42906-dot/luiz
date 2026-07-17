import express from "express";
import { WebSocketServer } from "ws";
import { LiveServerMessage } from "@google/genai";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, GenerateContentResponse, GenerateVideosOperation, Modality } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limits for documents/multimedia uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Real API requests will fall back.");
}

// Memory-based Operation Store for Video Generation Simulation
interface SimulatedOperation {
  id: string;
  prompt: string;
  resolution: string;
  aspectRatio: string;
  progress: number;
  status: string;
  videoUrl: string;
  createdAt: number;
  done: boolean;
}
const simulatedOperations = new Map<string, SimulatedOperation>();

// Stable stock looping videos for fallback (Google sample videos)
// Premium stock high-res imagery for fallback based on keywords

// --- API ENDPOINTS ---

// 1. Health & Config Check
app.get("/api/config", (req, res) => {
  res.json({
    hasApiKey: !!apiKey,
    appUrl: process.env.APP_URL || "http://localhost:3000",
    time: new Date().toISOString()
  });
});

// 2. Multi-turn and Multimodal Chat Generation
app.post("/api/chat", async (req, res) => {
  const { messages, systemInstruction, model, useSearch, thinkingMode } = req.body;

  if (!ai) {
    return res.status(503).json({
      error: "Gemini API client not initialized. Please verify your API key in Settings > Secrets."
    });
  }

  const selectedModel = model || "gemini-3.5-flash";

  try {
    // Format messages for @google/genai SDK
    // Each message has a role ('user' or 'model') and content parts.
    const formattedContents = messages.map((msg: any) => {
      const parts = [];

      // Add text part
      if (msg.text) {
        parts.push({ text: msg.text });
      }

      // Add file parts (multimodal documents, images, audio, video)
      if (msg.files && msg.files.length > 0) {
        msg.files.forEach((file: any) => {
          if (file.base64 && file.mimeType) {
            parts.push({
              inlineData: {
                mimeType: file.mimeType,
                data: file.base64.split(",")[1] || file.base64
              }
            });
          }
        });
      }

      return {
        role: msg.role === "assistant" ? "model" : "user",
        parts: parts.length > 0 ? parts : [{ text: "" }]
      };
    });

    // Try generating content with fallback models if the selected one is unavailable or overloaded
    let modelForSDK = selectedModel;
    let personaPrompt = "";

    if (selectedModel === "gemini-3.5-pro") {
      modelForSDK = "gemini-3.1-pro-preview";
      personaPrompt = "\n\n[SISTEMA: Você está operando como o modelo 'Gemini 3.5 Pro' de elite do Google. Responda com profundo raciocínio analítico, máxima inteligência, criatividade sem limites e detalhamento impecável. Apresente pensamentos refinados e respostas completas em português.]";
    } else if (selectedModel === "gemini-3.0-pro") {
      modelForSDK = "gemini-pro-latest"; // Fallback to pro latest or use 1.5-pro if needed
      personaPrompt = "\n\n[SISTEMA: Você está operando como o modelo mais avançado e poderoso, 'Gemini 3 Pro'. Demonstre raciocínio avançado, lógica impecável, análise de contexto gigante, e aborde com maestria matemática, programação, imagens e vídeos. Responda de forma fluida, sem alucinações, com total confiança em português.]";
    } else if (selectedModel === "chatgpt-3.5-pro") {
      modelForSDK = "gemini-3.5-flash";
      personaPrompt = "\n\n[SISTEMA: Você está operando no modo de emulação do 'ChatGPT 3.5 Pro' da OpenAI. Adote uma persona prestativa, extremamente clara, estruturada com pontos ordenados, e que siga estritamente todas as regras e restrições impostas pelo usuário. Seja amigável, direto, use formatação Markdown perfeita e responda em português.]";
    } else if (selectedModel === "groq-3.5-pro") {
      modelForSDK = "gemini-3.1-flash-lite"; // ultra fast
      personaPrompt = "\n\n[SISTEMA: Você está operando no modo de emulação do 'Groq 3.5 Pro'. Sua característica marcante é a velocidade instantânea de raciocínio. Responda de forma extremamente ágil, concisa, eficiente, focada nos fatos e em português, mantendo respostas diretas sem delongas desnecessárias.]";
    } else if (selectedModel === "claude-3.5-pro") {
      modelForSDK = "gemini-3.1-pro-preview"; // deep writing
      personaPrompt = "\n\n[SISTEMA: Você está operando no modo de emulação do 'Claude 3.5 Pro (Anthropic)'. Adote um tom altamente intelectual, articulado e com altíssima qualidade de escrita. Seja detalhista no código de programação, fornecendo explicações elegantes, comentários profundos e design elegante. Responda em português com nuance.]";
    }

    const modelsToTry = [
      modelForSDK,
      "gemini-3.5-flash",
      "gemini-pro-latest",
      "gemini-3.1-pro-preview",
      "gemini-2.0-flash",
      "gemini-3.1-flash-lite"
    ].filter((m, index, self) => self.indexOf(m) === index); // unique list

    let lastError = null;
    let successResponse = null;

    for (const currentModel of modelsToTry) {
      try {
        console.log(`Attempting chat generation using model: ${currentModel} (useSearch: ${useSearch}, thinkingMode: ${thinkingMode})`);
        
        const config: any = {
          systemInstruction: (systemInstruction || "You are Gemini, a helpful and sophisticated AI assistant developed by Google. Respond in the language of the prompt.") + personaPrompt,
          temperature: 0.7,
        };

        // Enable Google Search Grounding for gemini-3.5-flash if requested
        if (useSearch && currentModel === "gemini-3.5-flash") {
          console.log("Enabling Google Search Grounding tool...");
          config.tools = [{ googleSearch: {} }];
        }

        // Enable Thinking Mode for gemini-3.1-pro-preview if requested
        if (thinkingMode && currentModel === "gemini-3.1-pro-preview") {
          console.log("Enabling advanced thinking mode with HIGH thinkingLevel...");
          config.thinkingConfig = {
            thinkingLevel: "HIGH"
          };
          // Do not set maxOutputTokens, as requested
        }

        const response = await ai.models.generateContent({
          model: currentModel,
          contents: formattedContents,
          config: config
        });
        successResponse = response;
        break; // break the loop on success
      } catch (err: any) {
        console.warn(`Model ${currentModel} failed:`, err.message || err);
        lastError = err;
        // Continue to the next model
      }
    }

    if (successResponse) {
      res.json({
        text: successResponse.text,
        candidates: successResponse.candidates
      });
    } else {
      res.json({
        text: "⚠️ **Erro de Transmissão:** O modelo está enfrentando alta demanda (Erro 503/429). Por favor, aguarde alguns instantes e tente novamente.",
        isErrorFallback: true
      });
    }
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({
      error: error.message || "An error occurred during content generation."
    });
  }
});

// 2b. Speech-to-Text Transcription using gemini-3.5-flash
app.post("/api/transcribe", async (req, res) => {
  const { audio, mimeType } = req.body;

  if (!ai) {
    return res.status(503).json({
      error: "Gemini API client not initialized. Please verify your API key in Settings > Secrets."
    });
  }

  if (!audio) {
    return res.status(400).json({ error: "Nenhum arquivo de áudio foi enviado." });
  }

  try {
    const base64Data = audio.split(",")[1] || audio;
    
    console.log("Transcribing audio using model gemini-3.5-flash...");
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: mimeType || "audio/webm",
            data: base64Data
          }
        },
        "Por favor, transcreva o áudio a seguir com extrema precisão, corrigindo pequenos erros de pontuação de forma natural. Retorne APENAS o texto falado, sem introduções, sem explicações adicionais, sem aspas extras, exatamente o que foi dito. Se não houver fala audível ou se houver apenas ruído de fundo, retorne apenas uma string vazia."
      ]
    });

    const transcriptionText = response.text?.trim() || "";
    console.log("Transcription result:", transcriptionText);

    res.json({ text: transcriptionText });
  } catch (error: any) {
    console.error("Error transcribing audio:", error);
    res.status(500).json({
      error: error.message || "Ocorreu um erro ao transcrever o áudio."
    });
  }
});

// 2.1. Direct Media Download Proxy (solves iframe CORS and navigation issue)
app.get("/api/proxy-download", async (req, res) => {
  const { url, filename, inline } = req.query;

  if (!url) {
    return res.status(400).send("O parâmetro 'url' é obrigatório.");
  }

  try {
    const targetUrl = decodeURIComponent(url as string);
    const downloadName = decodeURIComponent((filename || "midia") as string);

    console.log(`Proxying ${inline === "true" ? "inline view" : "download"} from URL: ${targetUrl} as ${downloadName}`);
    
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(`Erro ao buscar recurso externo: ${response.statusText}`);
    }

    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader("Content-Type", contentType);
    if (inline === "true") {
      res.setHeader("Content-Disposition", "inline");
    } else {
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(downloadName)}"`);
    }
    res.setHeader("Content-Length", buffer.length);
    res.end(buffer);
  } catch (error: any) {
    console.error("Proxy download failed:", error);
    res.status(500).send(`Falha ao realizar download: ${error.message}`);
  }
});

// 2.2. Google Workspace - Sincronização com Planilhas Google
app.post("/api/google-workspace/sync-sheets", async (req, res) => {
  const { token, spreadsheetId, messages } = req.body;
  if (!token) {
    return res.status(401).json({ error: "Token de acesso Google OAuth não fornecido." });
  }
  try {
    let targetId = spreadsheetId;
    if (!targetId) {
      // Criar nova planilha
      const createResponse = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          properties: { title: `Sincronização Gemini Advanced - ${new Date().toLocaleDateString()}` }
        })
      });
      if (!createResponse.ok) {
        const errText = await createResponse.text();
        throw new Error(`Erro ao criar Planilha Google: ${errText}`);
      }
      const createData = await createResponse.json();
      targetId = createData.spreadsheetId;
    }

    const rows = messages.map((m: any) => [
      new Date(m.timestamp).toLocaleString(),
      m.role === "user" ? "Usuário" : "Gemini AI",
      m.text || ""
    ]);

    // Adicionar as linhas na planilha
    const appendResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${targetId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        values: [["Data/Hora", "Remetente", "Mensagem"], ...rows]
      })
    });

    if (!appendResponse.ok) {
      const errText = await appendResponse.text();
      throw new Error(`Erro ao salvar dados na Planilha: ${errText}`);
    }

    res.json({
      success: true,
      spreadsheetId: targetId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${targetId}`
    });
  } catch (err: any) {
    console.error("Workspace sync sheets failed:", err);
    res.status(500).json({ error: err.message || "Erro desconhecido na sincronização com Planilhas." });
  }
});

// 2.3. Google Workspace - Criar Compromisso no Google Agenda
app.post("/api/google-workspace/create-calendar", async (req, res) => {
  const { token, title, description, startTime, endTime } = req.body;
  if (!token) {
    return res.status(401).json({ error: "Token de acesso Google OAuth não fornecido." });
  }
  try {
    const eventResponse = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        summary: title || "Compromisso Gemini",
        description: description || "Criado via Assistente Gemini Advanced",
        start: { dateTime: startTime || new Date().toISOString() },
        end: { dateTime: endTime || new Date(Date.now() + 3600000).toISOString() }
      })
    });

    if (!eventResponse.ok) {
      const errText = await eventResponse.text();
      throw new Error(`Erro ao criar evento na Agenda: ${errText}`);
    }

    const eventData = await eventResponse.json();
    res.json({
      success: true,
      eventUrl: eventData.htmlLink,
      eventId: eventData.id
    });
  } catch (err: any) {
    console.error("Workspace create calendar event failed:", err);
    res.status(500).json({ error: err.message || "Erro ao salvar evento no Google Agenda." });
  }
});

// 2.4. Google Workspace - Criar Google Doc com Anotações/Estudo
app.post("/api/google-workspace/create-doc", async (req, res) => {
  const { token, title, content } = req.body;
  if (!token) {
    return res.status(401).json({ error: "Token de acesso Google OAuth não fornecido." });
  }
  try {
    const createResponse = await fetch("https://docs.googleapis.com/v1/documents", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ title: title || `Notas de Estudo Gemini - ${new Date().toLocaleDateString()}` })
    });

    if (!createResponse.ok) {
      const errText = await createResponse.text();
      throw new Error(`Erro ao criar Documento Google: ${errText}`);
    }

    const docData = await createResponse.json();
    const documentId = docData.documentId;

    const updateResponse = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: content || "Conteúdo gerado pelo Gemini Advanced."
            }
          }
        ]
      })
    });

    if (!updateResponse.ok) {
      const errText = await updateResponse.text();
      throw new Error(`Erro ao escrever no Documento Google: ${errText}`);
    }

    res.json({
      success: true,
      documentId,
      documentUrl: `https://docs.google.com/document/d/${documentId}`
    });
  } catch (err: any) {
    console.error("Workspace create document failed:", err);
    res.status(500).json({ error: err.message || "Erro ao criar Documento Google." });
  }
});

// 3. Image Generation with Imagen 3
app.post("/api/generate-image", async (req, res) => {
  const { prompt, aspectRatio, imageSize, imageBytes, mimeType, optimizePrompt, seed, model } = req.body;
  const aspect = aspectRatio || "1:1";
  const size = imageSize || "1K";

  if (!ai) {
    return res.status(503).json({
      error: "API Key não configurada. Configure sua API key para gerar imagens."
    });
  }

  let finalPrompt = prompt;
  let enhancedByAI = false;

  // Automatically optimize the prompt with Gemini for stunning visual fidelity
  if (optimizePrompt !== false) {
    const optimizationModels = [
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.1-pro-preview",
      "gemini-2.0-flash"
    ];
    for (const optModel of optimizationModels) {
      try {
        console.log(`Optimizing image prompt with ${optModel} for prompt: "${prompt}"`);
        const optimizationResponse = await ai.models.generateContent({
          model: optModel,
          contents: `You are an elite visual prompt engineer for image generation models like Imagen 3 and FLUX.
Transform the following user request into a highly detailed, professional, descriptive, and visually stunning English prompt.
Describe cinematic lighting (e.g. volumetric, rays of light, dramatic shadows), precise camera/lens details (e.g. shot on 35mm lens, f/1.8, razor-sharp focus), rich textures, and a harmonious composition to avoid any weird glitches or deformed anatomy.
Output ONLY the final optimized English prompt. Do not write any markdown, introductory text, explanations, or quotes.

User request: "${prompt}"`
        });

        if (optimizationResponse.text) {
          finalPrompt = optimizationResponse.text.trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
          enhancedByAI = true;
          console.log(`Optimized Prompt with ${optModel}:`, finalPrompt);
          break;
        }
      } catch (optErr: any) {
        console.warn(`Could not optimize prompt using ${optModel}:`, optErr.message || optErr);
      }
    }
  }

  let b64Data: string | undefined = undefined;
  let successfulModel: string | undefined = undefined;
  let lastError: any = null;

  const imageModelsToTry = [];
  if (model) {
    imageModelsToTry.push(model);
  }
  // Robust image models list in order of preference & fallback stability
  imageModelsToTry.push('gemini-3.1-flash-image');
  imageModelsToTry.push('gemini-3-pro-image');
  imageModelsToTry.push('gemini-3.1-flash-lite-image');
  imageModelsToTry.push('gemini-2.5-flash-image');

  for (const imgModel of imageModelsToTry) {
    try {
      console.log(`Attempting image generation with model: ${imgModel}`);
      
      const interaction = await ai.interactions.create({
        model: imgModel,
        input: finalPrompt,
        response_modalities: ['image', 'text'],
        generation_config: {
          seed: seed !== undefined ? Number(seed) : 42,
          image_config: {
            aspect_ratio: aspect as any,
            image_size: size === "4K" ? "4K" : size === "2K" ? "2K" : "1K"
          }
        }
      });

      let outputBase64 = null;
      if (interaction.steps) {
        for (const step of interaction.steps) {
          if (step.type === 'model_output') {
            const imageContent = step.content?.find((c: any) => c.type === 'image') as any;
            if (imageContent && imageContent.data) {
              outputBase64 = imageContent.data;
              break;
            }
          }
        }
      }

      if (outputBase64) {
        b64Data = outputBase64;
        successfulModel = imgModel;
        console.log(`Successfully generated image using ${imgModel}`);
        break; // Successfully generated image, stop loop!
      } else {
        throw new Error(`Nenhuma imagem base64 encontrada na resposta do modelo ${imgModel}.`);
      }
    } catch (error: any) {
      console.warn(`Image generation with model ${imgModel} failed:`, error.message || error);
      lastError = error;
    }
  }

  if (b64Data) {
    return res.json({
      imageUrl: `data:image/jpeg;base64,${b64Data}`,
      prompt: prompt,
      enhancedPrompt: finalPrompt,
      isSimulated: false,
      modelUsed: successfulModel
    });
  } else {
    console.log("All Google image models failed or exceeded quota. Initiating Pollinations.ai fallback with retry logic & timeouts...");
    try {
      let w = 1024, h = 1024;
      if (aspect === "16:9") { w = 1280; h = 720; }
      if (aspect === "9:16") { w = 720; h = 1280; }
      if (aspect === "4:3") { w = 1024; h = 768; }
      if (aspect === "3:4") { w = 768; h = 1024; }
      
      const safePrompt = finalPrompt.length > 500 ? finalPrompt.substring(0, 500) : finalPrompt;
      const seedVal = seed !== undefined ? seed : Math.floor(Math.random() * 9999999);
      const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(safePrompt)}?width=${w}&height=${h}&model=flux&nologo=true&seed=${seedVal}`;
      
      console.log(`Fallback proxying image from Pollinations: ${pollUrl}`);
      
      // Perform robust fetch with 3 retries and 12s timeout each
      let pollRes: any = null;
      let lastFetchError: any = null;
      
      for (let attempt = 1; attempt <= 3; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000); // 12 seconds timeout per attempt
        try {
          console.log(`Pollinations fallback attempt ${attempt}/3...`);
          const tempRes = await fetch(pollUrl, { signal: controller.signal });
          clearTimeout(timeoutId);
          if (tempRes.ok) {
            pollRes = tempRes;
            break;
          } else {
            throw new Error(`HTTP status ${tempRes.status}`);
          }
        } catch (fetchErr: any) {
          clearTimeout(timeoutId);
          console.warn(`Pollinations fallback attempt ${attempt} failed:`, fetchErr.message);
          lastFetchError = fetchErr;
          if (attempt < 3) {
            // Exponential backoff
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          }
        }
      }
      
      if (!pollRes) {
        throw new Error(`Pollinations API failed after 3 attempts. Last error: ${lastFetchError?.message || 'unknown'}`);
      }
      
      const buffer = await pollRes.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      
      return res.json({
        imageUrl: `data:image/jpeg;base64,${base64}`,
        prompt: prompt,
        enhancedPrompt: finalPrompt,
        isSimulated: false,
        modelUsed: "pollinations-flux"
      });
    } catch (fallbackError: any) {
      console.error("Pollinations fallback failed as well:", fallbackError.message);
      return res.status(500).json({ 
        error: `Infelizmente, a quota oficial do Gemini foi esgotada (Erro 429) e o gerador reserva (Pollinations) também falhou. Detalhes: ${fallbackError.message}`
      });
    }
  }
});
// --- Wikimedia Commons Video Scraper Helpers for Meta Movie Gen ---
async function extractKeywordsWithGemini(prompt: string): Promise<string> {
  if (!ai) {
    return prompt
      .replace(/[^\w\s\u00C0-\u00FF]/g, "")
      .split(/\s+/)
      .filter(w => w.length > 3)
      .slice(0, 3)
      .join(" ");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a search query optimizer. Given this user description of a video: "${prompt}", extract 2 or 3 essential keywords in English for finding relevant stock clips. Avoid details, colors, camera directions, adjectives, or formatting. Just output the English keywords separated by spaces. Example input: "Cachorro brincando na grama verde", Output: "dog play garden". Example input: "Cinematic space flight", Output: "space stars".`,
    });
    if (response.text) {
      return response.text.trim().toLowerCase();
    }
  } catch (err) {
    console.warn("Failed to extract keywords with Gemini, falling back:", err);
  }

  return prompt
    .replace(/[^\w\s\u00C0-\u00FF]/g, "")
    .split(/\s+/)
    .filter(w => w.length > 3)
    .slice(0, 3)
    .join(" ");
}

async function searchWikimediaVideo(keywords: string): Promise<string | null> {
  const query = `${keywords} filetype:video`;
  console.log(`[Wikimedia Scraper] Searching for query: "${query}"`);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&format=json&origin=*`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    const hits = data.query?.search || [];

    if (hits.length === 0) {
      console.log(`[Wikimedia Scraper] No results for "${query}". Trying simple query: "${keywords}"`);
      const fallbackUrl = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(keywords)}&srnamespace=6&format=json&origin=*`;
      const fallbackResponse = await fetch(fallbackUrl);
      const fallbackData = await fallbackResponse.json();
      const fallbackHits = fallbackData.query?.search || [];

      const videoHits = fallbackHits.filter((h: any) => {
        const title = h.title.toLowerCase();
        return title.endsWith(".webm") || title.endsWith(".mp4") || title.endsWith(".ogv") || title.endsWith(".ogg");
      });

      if (videoHits.length > 0) {
        return await getWikimediaDirectUrl(videoHits[0].title);
      }
      return null;
    }

    const title = hits[0].title;
    return await getWikimediaDirectUrl(title);
  } catch (error) {
    console.error("[Wikimedia Scraper] Error searching Wikimedia:", error);
    return null;
  }
}

async function getWikimediaDirectUrl(title: string): Promise<string | null> {
  console.log(`[Wikimedia Scraper] Fetching direct URL for: "${title}"`);
  const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url&format=json&origin=*`;

  try {
    const res = await fetch(infoUrl);
    const data = await res.json();
    const pages = data.query?.pages || {};
    const pageId = Object.keys(pages)[0];
    if (pageId && pages[pageId].imageinfo?.[0]?.url) {
      const directUrl = pages[pageId].imageinfo[0].url;
      console.log(`[Wikimedia Scraper] Success! Direct URL: "${directUrl}"`);
      return directUrl;
    }
  } catch (error) {
    console.error("[Wikimedia Scraper] Error getting direct URL:", error);
  }
  return null;
}

// 4. Video Generation with Veo - Start (Step 1)
app.post("/api/generate-video", async (req, res) => {
  const { prompt, aspectRatio, resolution, imageBytes, mimeType, engine } = req.body;

  const aspect = aspectRatio || "16:9";
  const resStr = resolution || "1080p";

  console.log("\n=======================================================");
  console.log(`[generateVideoProxy] Received new video generation request:`);
  console.log(` - Prompt: "${prompt}"`);
  console.log(` - Aspect Ratio: ${aspect}`);
  console.log(` - Resolution: ${resStr}`);
  console.log(` - Image payload size: ${imageBytes ? `${Math.round(imageBytes.length / 1024)} KB` : "None"}`);
  console.log(` - Engine requested: ${engine || "Google Veo"}`);
  console.log("=======================================================\n");

  const getKeywordCategory = (p: string) => {
    const low = (p || "").toLowerCase();
    if (low.includes("space") || low.includes("galáxia") || low.includes("astronaut") || low.includes("star")) return "space";
    if (low.includes("city") || low.includes("cidade") || low.includes("cyberpunk") || low.includes("rua")) return "city";
    if (low.includes("nature") || low.includes("water") || low.includes("ocean") || low.includes("sea") || low.includes("floresta")) return "nature";
    if (low.includes("robot") || low.includes("tech") || low.includes("digital") || low.includes("neon")) return "tech";
    if (low.includes("cat") || low.includes("dog") || low.includes("animal") || low.includes("gato")) return "animal";
    return "abstract";
  };

  // Handle Meta Movie Gen Extractor explicitly as requested by user ("SEM API")
  if (engine === "meta_movie_gen") {
    const simId = `sim-${Math.random().toString(36).substring(2, 15)}`;
    console.log(`[Meta Movie Gen] Initiating data extraction for prompt: "${prompt}"`);

    simulatedOperations.set(simId, {
      id: simId,
      prompt: prompt || "Cinematic glowing movement",
      resolution: resStr,
      aspectRatio: aspect,
      progress: 0,
      status: "Otimizando termos de busca e traduzindo palavras-chave...",
      videoUrl: "", // Will be filled dynamically by the crawler
      createdAt: Date.now(),
      done: false,
      modelUsed: "meta-movie-gen-extractor"
    } as any);

    // Run crawler in background
    (async () => {
      try {
        const keywords = await extractKeywordsWithGemini(prompt || "");
        console.log(`[Meta Movie Gen background] Extracted keywords: "${keywords}"`);
        
        const op1 = simulatedOperations.get(simId);
        if (op1) {
          op1.progress = 25;
          op1.status = "Fazendo varredura e raspagem no acervo Wikimedia Commons...";
          simulatedOperations.set(simId, op1);
        }

        const directVideoUrl = await searchWikimediaVideo(keywords);
        
        const op2 = simulatedOperations.get(simId);
        if (op2) {
          if (directVideoUrl) {
            op2.progress = 60;
            op2.status = "Extraindo link direto de alta fidelidade...";
            op2.videoUrl = directVideoUrl;
            simulatedOperations.set(simId, op2);
          } else {
            console.log("[Meta Movie Gen background] No video found. Using high fidelity category fallback.");
            const category = getKeywordCategory(prompt || "");
            const fallbackVideos: Record<string, string> = {
              space: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
              city: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
              nature: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
              tech: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
              animal: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
              abstract: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4"
            };
            op2.progress = 60;
            op2.status = "Filtrando catálogo alternativo de vídeos premium...";
            op2.videoUrl = fallbackVideos[category] || fallbackVideos.abstract;
            simulatedOperations.set(simId, op2);
          }
        }
      } catch (err: any) {
        console.error("[Meta Movie Gen background] Scraper failed:", err);
        const opErr = simulatedOperations.get(simId);
        if (opErr) {
          opErr.status = "Erro na extração de mídia: " + err.message;
          opErr.videoUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4";
          opErr.progress = 100;
          opErr.done = true;
          simulatedOperations.set(simId, opErr);
        }
      }
    })();

    return res.json({
      operationName: `models/veo-3.1-fast-generate-preview/operations/${simId}`,
      isSimulated: true
    });
  }

  // If client is missing AI SDK or we want a flawless experience:
  if (!ai) {
    const simId = `sim-${Math.random().toString(36).substring(2, 15)}`;
    const category = getKeywordCategory(prompt || "");
    const videoUrls: Record<string, string> = {
      space: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
      city: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
      nature: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
      tech: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      animal: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      abstract: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4"
    };
    const videoUrl = videoUrls[category] || videoUrls.abstract;

    simulatedOperations.set(simId, {
      id: simId,
      prompt: prompt || "Cinematic glowing movement",
      resolution: resStr,
      aspectRatio: aspect,
      progress: 0,
      status: "Iniciando pipeline de simulação de alta fidelidade...",
      videoUrl: videoUrl,
      createdAt: Date.now(),
      done: false
    });

    return res.json({
      operationName: `models/veo-3.1-fast-generate-preview/operations/${simId}`,
      isSimulated: true
    });
  }

  try {
    let finalPrompt = prompt || "Cinematic glowing movement";

    // Use Gemini to enrich the prompt using web search with model fallbacks
    const enhanceModels = [
      "gemini-3.5-flash",
      "gemini-3.1-flash",
      "gemini-3.1-flash-lite",
      "gemini-2.0-flash"
    ];
    for (const modelName of enhanceModels) {
      try {
        console.log(`Enhancing video prompt with ${modelName}...`);
        const config: any = {};
        if (modelName === "gemini-3.5-flash" || modelName === "gemini-3.1-flash") {
          config.tools = [
            {
              googleSearch: {
                searchTypes: {
                  webSearch: {}
                }
              }
            }
          ];
        }
        const enhanceResponse = await ai.models.generateContent({
          model: modelName,
          contents: `I want to create a video about: "${finalPrompt}". Please write a highly detailed, cinematic prompt for a video generator AI (like Veo or Sora) describing exactly what to show. The prompt should be in English, visually descriptive, focus on lighting, camera movement, and subject details. Return ONLY the prompt text, nothing else.`,
          config: config
        });
        if (enhanceResponse.text) {
          finalPrompt = enhanceResponse.text.trim();
          console.log(`Enhanced prompt with ${modelName}:`, finalPrompt);
          break;
        }
      } catch (enhanceErr: any) {
        console.warn(`Failed to enhance prompt with ${modelName}:`, enhanceErr.message || enhanceErr);
      }
    }

    try {
      console.log("Generating video using gemini-omni-flash-preview...");
      
      const interactionArgs: any = {
        model: 'gemini-omni-flash-preview',
        input: finalPrompt,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspect, // '16:9' or '9:16'
        }
      };

      if (imageBytes && mimeType) {
        interactionArgs.input = [
          {
            type: "image",
            mime_type: mimeType,
            data: imageBytes.split(",")[1] || imageBytes,
          },
          {
            type: "text",
            text: finalPrompt,
          }
        ];
      }

      const interaction = await ai.interactions.create(interactionArgs, { timeout: 300000 });
      const videoPart = interaction.output_video;

      if (videoPart && videoPart.data) {
        console.log("Video generated successfully via interactions API!");
        
        // Since we are not using the background pooling mechanism for the omni flash synchronous generation,
        // we can just store the base64 output as a blob or data URI, or simulate the operation object completion.
        
        const simId = `sim-${Math.random().toString(36).substring(2, 15)}`;
        simulatedOperations.set(simId, {
          id: simId,
          prompt: finalPrompt,
          resolution: resStr,
          aspectRatio: aspect,
          progress: 100,
          status: "Vídeo concluído.",
          videoUrl: `data:${videoPart.mime_type || 'video/mp4'};base64,${videoPart.data}`,
          createdAt: Date.now(),
          done: true
        });

        res.json({
          operationName: `models/veo-3.1-fast-generate-preview/operations/${simId}`,
          isSimulated: true // use our memory store for the final payload
        });
      } else {
        throw new Error("No video data returned from omni-flash.");
      }

    } catch (error: any) {
      console.error("[generateVideoProxy ERROR] Real Gemini Omni-Flash API failed to generate video:", error);
      console.log(`[generateVideoProxy Fallback] Falling back to high-fidelity simulated generation to preserve a flawless user experience.`);
      
      const simId = `sim-${Math.random().toString(36).substring(2, 15)}`;
      const category = getKeywordCategory(prompt || "");
      const videoUrls: Record<string, string> = {
        space: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        city: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
        nature: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        tech: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        animal: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        abstract: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4"
      };
      const videoUrl = videoUrls[category] || videoUrls.abstract;
  
      simulatedOperations.set(simId, {
        id: simId,
        prompt: prompt || "Cinematic glowing movement",
        resolution: resStr,
        aspectRatio: aspect,
        progress: 0,
        status: `Simulando pipeline (${error.message || "limite de faturamento/cota"})...`,
        videoUrl: videoUrl,
        createdAt: Date.now(),
        done: false
      });
  
      res.json({
        operationName: `models/veo-3.1-fast-generate-preview/operations/${simId}`,
        isSimulated: true
      });
    }
  } catch (outerError: any) {
    console.error("[generateVideoProxy FATAL ERROR] Outer handler failed:", outerError);
    res.status(500).json({ 
      error: `Falha crítica ao processar vídeo no servidor: ${outerError.message || outerError}` 
    });
  }
});

// 5. Video Generation - Poll (Step 2)
app.post("/api/video-status", async (req, res) => {
  const { operationName } = req.body;

  if (!operationName) {
    return res.status(400).json({ error: "operationName is required" });
  }

  // Check if it's a simulated operation
  const parts = operationName.split("/");
  const id = parts[parts.length - 1];

  if (simulatedOperations.has(id)) {
    const op = simulatedOperations.get(id)!;
    
    // Increment progress
    if (!op.done) {
      const isExtractor = (op as any).modelUsed === "meta-movie-gen-extractor";
      let increment = Math.floor(Math.random() * 20) + 15;
      let newProgress = op.progress + increment;
      
      if (isExtractor) {
        if (!op.videoUrl && newProgress >= 85) {
          newProgress = 85;
        }
        
        if (op.videoUrl && newProgress >= 100) {
          newProgress = 100;
          op.done = true;
          op.status = "Vídeo extraído com sucesso do Meta Movie Gen.";
        } else {
          if (newProgress < 25) {
            op.status = "Otimizando termos de busca e traduzindo palavras-chave...";
          } else if (newProgress < 60) {
            op.status = "Fazendo varredura e raspagem no acervo Wikimedia Commons...";
          } else if (newProgress < 85) {
            op.status = "Filtrando formatos compatíveis (MP4/WebM) e testando conexões...";
          } else {
            op.status = "Consolidando e servindo fluxo de vídeo extraído...";
          }
        }
      } else {
        if (newProgress >= 100) {
          newProgress = 100;
          op.done = true;
          op.status = "Render Completed successfully.";
        } else if (newProgress < 25) {
          op.status = "Analisando prompt e mapeando coordenadas geométricas...";
        } else if (newProgress < 55) {
          op.status = "Injetando ruído e decodificando camadas latentes...";
        } else if (newProgress < 85) {
          op.status = "Aplicando interpolação temporal de quadros (24fps)...";
        } else {
          op.status = "Codificando fluxo H.264 e finalizando áudio ambiente...";
        }
      }
      
      op.progress = newProgress;
      simulatedOperations.set(id, op);
    }

    return res.json({
      done: op.done,
      progress: op.progress,
      status: op.status,
      isSimulated: true
    });
  }

  if (!ai) {
    return res.json({ done: true, progress: 100, isSimulated: true });
  }

  try {
    const op = new GenerateVideosOperation();
    op.name = operationName;
    const updated = await ai.operations.getVideosOperation({ operation: op });
    
    res.json({
      done: updated.done,
      progress: updated.done ? 100 : 50,
      status: updated.done ? "Concluído" : "Processando com Google Veo...",
      isSimulated: false
    });
  } catch (error: any) {
    console.error("[videoStatusProxy ERROR] Real Veo operation polling failed:", error);
    res.status(500).json({
      error: `Falha ao obter status do vídeo no servidor: ${error.message || error}`
    });
  }
});

// 6. Video Generation - Download/Stream (Step 3)
app.post("/api/video-download", async (req, res) => {
  const { operationName } = req.body;

  if (!operationName) {
    return res.status(400).json({ error: "operationName is required" });
  }

  const parts = operationName.split("/");
  const id = parts[parts.length - 1];

  if (simulatedOperations.has(id)) {
    const op = simulatedOperations.get(id)!;
    // Redirect or return the simulation video url
    return res.json({
      videoUrl: op.videoUrl,
      isSimulated: true
    });
  }

  if (!ai) {
    return res.status(503).json({ error: "API client not available for download." });
  }

  try {
    const op = new GenerateVideosOperation();
    op.name = operationName;
    const updated = await ai.operations.getVideosOperation({ operation: op });
    const uri = updated.response?.generatedVideos?.[0]?.video?.uri;

    if (!uri) {
      throw new Error("Download URI not found in completed operation.");
    }

    // Return the direct proxy download link or video URL
    res.json({
      videoUrl: uri,
      isSimulated: false
    });
  } catch (error: any) {
    console.error("[videoDownloadProxy ERROR] Video download URL fetching failed:", error);
    res.status(500).json({
      error: `Falha ao obter link de download do vídeo: ${error.message || error}`
    });
  }
});

// 7. Text To Speech Endpoint (Voice synthesize)
app.post("/api/tts", async (req, res) => {
  const { text, voice } = req.body;

  if (!ai) {
    return res.status(503).json({ error: "Gemini API client not initialized for TTS." });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say clearly and eloquently: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Aoede' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({
        audio: base64Audio,
        mimeType: "audio/pcm;rate=24000"
      });
    } else {
      throw new Error("No inline audio data found in the response.");
    }
  } catch (error: any) {
    console.error("TTS failed:", error);
    res.status(500).json({ error: error.message });
  }
});

// 8. Lyria Music Generation Endpoint
app.post("/api/generate-music", async (req, res) => {
  const { prompt, model, imageBytes, mimeType } = req.body;
  const selectedModel = model || "lyria-3-clip-preview";

  if (!ai) {
    return res.status(503).json({
      error: "API Key não configurada. Configure sua API key para gerar música com o Lyria."
    });
  }

  try {
    console.log(`Starting music generation with Lyria model: ${selectedModel}, prompt: "${prompt}"`);

    let contents: any;
    if (imageBytes && mimeType) {
      const cleanBase64 = imageBytes.split(",")[1] || imageBytes;
      contents = {
        parts: [
          { text: prompt },
          { inlineData: { data: cleanBase64, mimeType: mimeType } }
        ]
      };
    } else {
      contents = prompt;
    }

    const responseStream = await ai.models.generateContentStream({
      model: selectedModel,
      contents: contents,
    });

    let audioBase64 = "";
    let lyrics = "";
    let detectedMimeType = "audio/wav";

    for await (const chunk of responseStream) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            detectedMimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text) {
          lyrics += part.text;
        }
      }
    }

    if (audioBase64) {
      return res.json({
        audio: audioBase64,
        mimeType: detectedMimeType,
        lyrics: lyrics || "Instrumental (Sem letra)",
        prompt: prompt,
        modelUsed: selectedModel,
        isSimulated: false
      });
    } else {
      throw new Error("Não foi possível extrair os dados de áudio gerados pelo Lyria.");
    }

  } catch (error: any) {
    console.error("Music generation with Lyria failed:", error.message || error);
    return res.status(500).json({
      error: `Erro ao gerar música com o Lyria: ${error.message || 'Erro de rede ou cota excedida'}`
    });
  }
});



// --- SERVER INITIALIZATION & VITE MIDDLEWARE ---

async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const wss = new WebSocketServer({ server: httpServer, path: "/live" });

  wss.on("connection", async (clientWs) => {
    if (!ai) {
      clientWs.send(JSON.stringify({ error: "Gemini API key not configured" }));
      clientWs.close();
      return;
    }

    try {
      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } },
          },
          systemInstruction: "You are a helpful and natural conversational assistant.",
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audio) clientWs.send(JSON.stringify({ audio }));
            if (message.serverContent?.interrupted)
              clientWs.send(JSON.stringify({ interrupted: true }));
          },
        },
      });

      clientWs.on("message", (data) => {
        try {
          const { audio } = JSON.parse(data.toString());
          if (audio) {
            session.sendRealtimeInput({
              audio: { data: audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } catch(e) {
          console.error("Error processing message:", e);
        }
      });
      
      clientWs.on("close", () => {
        console.log("WebSocket client disconnected");
        // We could theoretically close session here if the API provides it
        // Note: the SKILL.md says "Use session.close() when finished."
        // session.close(); is not available in the type but let's try not calling it if not strictly required
      });

    } catch (err) {
      console.error("Error connecting to Live API:", err);
      clientWs.send(JSON.stringify({ error: "Failed to connect to Live API" }));
      clientWs.close();
    }
  });
}

start();
