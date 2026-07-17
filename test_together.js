import fetch from "node-fetch";
async function run() {
  const response = await fetch("https://api.together.xyz/v1/images/generations", {
    method: "POST",
    headers: {
      "Authorization": "Bearer fake_key",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "black-forest-labs/FLUX.1-schnell",
      prompt: "a cat"
    })
  });
  console.log(response.status);
  console.log(await response.json());
}
run();
