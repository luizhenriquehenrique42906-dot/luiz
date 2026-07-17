import fetch from "node-fetch";

async function run() {
  const response = await fetch("http://localhost:3000/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      prompt: "Uma foto cinematográfica em close-up de um dragão cibernético", 
      aspectRatio: "16:9",
      optimizePrompt: true,
      seed: 42
    })
  });
  const data = await response.json();
  console.log(data);
}
run();
