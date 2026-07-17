import re

with open("src/components/ImagenCreator.tsx", "r") as f:
    content = f.read()

# Add imageFile state
if "const [imageFile, setImageFile] = React.useState" not in content:
    content = content.replace(
        "const [prompt, setPrompt] = React.useState(\"\");",
        """const [prompt, setPrompt] = React.useState("");
  const [imageFile, setImageFile] = React.useState<{base64: string, mimeType: string, url: string} | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);"""
    )

# Update onGenerateImage definition
content = content.replace(
    "onGenerateImage: (prompt: string, aspectRatio: string) => Promise<{ imageUrl: string; isSimulated: boolean; error?: string }>;",
    "onGenerateImage: (prompt: string, aspectRatio: string, imageFile?: { base64: string; mimeType: string }) => Promise<{ imageUrl: string; isSimulated: boolean; error?: string }>;"
)

# Update the call to onGenerateImage
content = content.replace(
    "const res = await onGenerateImage(prompt, selectedRatio);",
    """const imagePayload = imageFile ? { base64: imageFile.base64, mimeType: imageFile.mimeType } : undefined;
      const res = await onGenerateImage(prompt, selectedRatio, imagePayload);"""
)

# Add file upload handler
if "const handleFileSelect =" not in content:
    upload_handler = """  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = (event.target?.result as string).split(',')[1];
        setImageFile({
          base64: base64String,
          mimeType: file.type,
          url: URL.createObjectURL(file)
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
"""
    content = content.replace("const handlePresetClick = (text: string) => {", upload_handler + "\n  const handlePresetClick = (text: string) => {")

# Add upload button UI in textarea container
ui_update = """          {/* Prompt Input */}
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Sparkles size={11} className="text-blue-400 animate-pulse" />
              O que você deseja desenhar ou editar? (Em inglês ou português)
            </label>
            <div className="relative border border-zinc-800 focus-within:border-pink-500 focus-within:ring-1 focus-within:ring-pink-500 rounded-xl bg-zinc-950 transition-all p-2">
              {imageFile && (
                <div className="relative inline-block mb-2">
                  <img src={imageFile.url} alt="Referência" className="h-16 rounded object-cover border border-zinc-800" />
                  <button onClick={removeImage} className="absolute -top-2 -right-2 bg-zinc-900 border border-zinc-700 text-zinc-400 rounded-full p-0.5 hover:text-white transition-colors"><AlertCircle size={12} /></button>
                </div>
              )}
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ex: A futuristic majestic lion made of blue plasma and glowing crystals..."
                className="w-full bg-transparent p-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none min-h-[70px] resize-none"
                id="imagen-prompt-input"
              />
              <div className="flex justify-between items-center mt-2 border-t border-zinc-800/50 pt-2">
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  className="hidden" 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 text-zinc-400 hover:text-pink-400 hover:bg-zinc-900 rounded-lg transition-colors flex items-center gap-1 text-[10px]"
                  title="Usar imagem de referência para edição"
                >
                  <ImageIcon size={14} /> Editar Imagem
                </button>
              </div>
            </div>
          </div>"""

# we need to replace the old Prompt Input div.
old_ui = """          {/* Prompt Input */}
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Sparkles size={11} className="text-blue-400 animate-pulse" />
              O que você deseja desenhar? (Em inglês ou português)
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: A futuristic majestic lion made of blue plasma and glowing crystals, dark cosmic background, cyberpunk fantasy digital art..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 rounded-xl p-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none min-h-[90px] resize-y transition-all"
              id="imagen-prompt-input"
            />
          </div>"""

content = content.replace(old_ui, ui_update)

with open("src/components/ImagenCreator.tsx", "w") as f:
    f.write(content)

print("Updated ImagenCreator.tsx")
