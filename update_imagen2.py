import re

with open("src/components/ImagenCreator.tsx", "r") as f:
    content = f.read()

# Replace everything from "O que você deseja desenhar" label to the end of textarea's div
pattern = r'<label className="block text-xs font-semibold text-zinc-400 mb-1\.5 flex items-center gap-1">.*?</textarea>\s*</div>'

ui_update = """<label className="block text-xs font-semibold text-zinc-400 mb-1.5 flex items-center gap-1">
              <Sparkles size={11} className="text-blue-400 animate-pulse" />
              O que você deseja desenhar ou editar? (Em inglês ou português)
            </label>
            <div className="relative border border-zinc-800 focus-within:border-pink-500 focus-within:ring-1 focus-within:ring-pink-500 rounded-xl bg-zinc-950 transition-all p-2">
              {imageFile && (
                <div className="relative inline-block mb-2">
                  <img src={imageFile.url} alt="Referência" className="h-16 rounded object-cover border border-zinc-800" />
                  <button onClick={removeImage} className="absolute -top-2 -right-2 bg-zinc-900 border border-zinc-700 text-zinc-400 rounded-full p-0.5 hover:text-white transition-colors">x</button>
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

new_content = re.sub(pattern, ui_update, content, flags=re.DOTALL)

with open("src/components/ImagenCreator.tsx", "w") as f:
    f.write(new_content)

print("Updated ImagenCreator.tsx")
