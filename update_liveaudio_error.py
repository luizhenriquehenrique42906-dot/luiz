import re

with open("src/components/LiveAudio.tsx", "r") as f:
    content = f.read()

old_error = """        } catch (err) {
          console.error("Mic access denied:", err);
          setError("Microfone não autorizado.");
          disconnect();
        }"""

new_error = """        } catch (err) {
          console.error("Mic access denied:", err);
          setError("Microfone não autorizado. O preview da página pode bloquear o áudio. Tente clicar em 'Abrir em nova aba' no canto superior direito do seu navegador.");
          disconnect();
        }"""

content = content.replace(old_error, new_error)

with open("src/components/LiveAudio.tsx", "w") as f:
    f.write(content)

print("Updated LiveAudio.tsx for error handling")
