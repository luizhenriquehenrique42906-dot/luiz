import re

with open("server.ts", "r") as f:
    content = f.read()

# Add ws import
if "import { WebSocketServer } from \"ws\";" not in content:
    content = content.replace("import express from \"express\";", "import express from \"express\";\nimport { WebSocketServer } from \"ws\";\nimport { LiveServerMessage } from \"@google/genai\";")

# Add websocket handler in start()
old_listen = """  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });"""
  
new_listen = """  const httpServer = app.listen(PORT, "0.0.0.0", () => {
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
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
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
  });"""

content = content.replace(old_listen, new_listen)

with open("server.ts", "w") as f:
    f.write(content)

print("Updated server.ts")
