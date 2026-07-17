import re

with open("src/components/LiveAudio.tsx", "r") as f:
    content = f.read()

decode_old = """            if (!outputAudioCtxRef.current) return;
            const ctx = outputAudioCtxRef.current;
            const buffer = await ctx.decodeAudioData(bytes.buffer);
            
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            
            const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
            source.start(startTime);
            nextStartTimeRef.current = startTime + buffer.duration;"""

decode_new = """            if (!outputAudioCtxRef.current) return;
            const ctx = outputAudioCtxRef.current;
            
            // Decode 16-bit PCM little-endian to Float32
            const view = new DataView(bytes.buffer);
            const floatArray = new Float32Array(bytes.length / 2);
            for (let i = 0; i < floatArray.length; i++) {
              const int16 = view.getInt16(i * 2, true);
              floatArray[i] = int16 < 0 ? int16 / 0x8000 : int16 / 0x7FFF;
            }
            
            const buffer = ctx.createBuffer(1, floatArray.length, 24000);
            buffer.copyToChannel(floatArray, 0);
            
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            
            const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
            source.start(startTime);
            nextStartTimeRef.current = startTime + buffer.duration;"""

content = content.replace(decode_old, decode_new)

with open("src/components/LiveAudio.tsx", "w") as f:
    f.write(content)
