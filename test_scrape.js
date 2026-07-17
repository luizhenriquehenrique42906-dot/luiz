import fetch from "node-fetch";

async function run() {
  const query = "cat playing";
  const url = `https://pixabay.com/api/videos/?key=44778151-a2cb70503fc291938924b4334&q=${encodeURIComponent(query)}&per_page=5`;
  try {
    console.log("Fetching Pixabay video search via API key...");
    const res = await fetch(url);
    const data = await res.json();
    console.log("Success! Found videos count:", data.hits?.length);
    if (data.hits && data.hits.length > 0) {
      console.log("First video URL:", data.hits[0].videos?.medium?.url);
    }
  } catch(e) {
    console.error("Failed Pixabay API:", e.message);
  }
}
run();
