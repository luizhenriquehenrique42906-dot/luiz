import re

with open("server.ts", "r") as f:
    content = f.read()

old_code = """  try {
    // gemini-3.1-flash-image-preview is required for image editing via interactions
    const modelsToTry = [
      'gemini-3.1-flash-image-preview',
      'gemini-3.1-flash-image',
      'gemini-3-pro-image-preview',
      'gemini-3-pro-image',
      'gemini-2.5-flash-image',
      'gemini-3.1-flash-lite-image'
    ];

    let successResponse = null;
    let lastError = null;

    for (const model of modelsToTry) {
      try {
        console.log(`Attempting image generation/editing using model: ${model}`);
        
        const inputParts: any[] = [];
        if (imageBytes) {
           inputParts.push({
             type: "image",
             data: imageBytes,
             mime_type: mimeType || "image/png"
           });
        }
        inputParts.push({
           type: "text",
           text: prompt
        });

        const response = await ai.interactions.create({
          model: model,
          input: inputParts,
          response_modalities: ['image', 'text'],
          generation_config: {
            image_config: {
              aspect_ratio: aspect,
              image_size: size
            }
          }
        });
        
        successResponse = response;
        break;
      } catch (err: any) {
        console.warn(`Model ${model} failed for image gen:`, err.message || err);
        lastError = err;
      }
    }

    if (!successResponse) {
      throw lastError || new Error("All image models failed.");
    }

    let b64Data: string | null = null;
    for (const step of successResponse.steps) {
      if (step.type === 'model_output') {
        const imageContent = step.content?.find((c: any) => c.type === 'image');
        if (imageContent && imageContent.data) {
          b64Data = imageContent.data;
          break;
        }
      }
    }

    if (b64Data) {
      res.json({
        imageUrl: `data:image/png;base64,${b64Data}`,
        prompt: prompt,
        isSimulated: false
      });
    } else {
      throw new Error("Nenhuma imagem base64 encontrada na resposta do modelo.");
    }"""

new_code = """  try {
    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: aspect
      }
    });

    const b64Data = response.generatedImages?.[0]?.image?.imageBytes;

    if (b64Data) {
      res.json({
        imageUrl: `data:image/jpeg;base64,${b64Data}`,
        prompt: prompt,
        isSimulated: false
      });
    } else {
      throw new Error("Nenhuma imagem base64 encontrada na resposta do modelo.");
    }"""

content = content.replace(old_code, new_code)

with open("server.ts", "w") as f:
    f.write(content)

print("Updated server.ts")
