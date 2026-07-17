import re

with open("server.ts", "r") as f:
    content = f.read()

old_image = """    try {
      // Fallback to pollinations API for reliable generation if Gemini fails
      let w = 1024, h = 1024;
      if (aspect === "16:9") { w = 1280; h = 720; }
      if (aspect === "9:16") { w = 720; h = 1280; }
      if (aspect === "4:3") { w = 1024; h = 768; }
      
      const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&nologo=true`;
      
      const pollRes = await fetch(pollUrl);
      if (!pollRes.ok) throw new Error("Pollinations API failed");
      
      const arrayBuffer = await pollRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64 = buffer.toString('base64');
      
      return res.json({
        imageUrl: `data:image/jpeg;base64,${base64}`,
        prompt: prompt,
        isSimulated: false
      });
    } catch (fallbackError: any) {
      console.error("Fallback image generation failed:", fallbackError);
      let errorMessage = error.message || "Failed to generate image";
      if (errorMessage.includes("quota") || errorMessage.includes("429")) {
        errorMessage = "O limite de requisições da API foi atingido.";
      }
      return res.status(500).json({ error: errorMessage });
    }"""

new_image = """    try {
      // Fallback to pollinations API for reliable generation if Gemini fails
      let w = 1024, h = 1024;
      if (aspect === "16:9") { w = 1280; h = 720; }
      if (aspect === "9:16") { w = 720; h = 1280; }
      if (aspect === "4:3") { w = 1024; h = 768; }
      
      const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&nologo=true`;
      
      return res.json({
        imageUrl: pollUrl,
        prompt: prompt,
        isSimulated: false
      });
    } catch (fallbackError: any) {
      return res.status(500).json({ error: "Falha geral ao gerar imagem." });
    }"""

content = content.replace(old_image, new_image)

with open("server.ts", "w") as f:
    f.write(content)

print("Updated server.ts for direct pollinations url")
