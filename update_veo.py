import re

with open("server.ts", "r") as f:
    content = f.read()

# Update Veo model
old_veo = "model: 'veo-3.1-lite-generate-preview',"
new_veo = "model: 'veo-3.1-fast-generate-preview',"
content = content.replace(old_veo, new_veo)

with open("server.ts", "w") as f:
    f.write(content)

print("Updated server.ts for Veo model")
