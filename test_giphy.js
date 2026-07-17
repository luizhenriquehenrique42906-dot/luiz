import fetch from "node-fetch";

async function run() {
  const query = "cyberpunk city";
  const url = `https://api.giphy.com/v1/gifs/search?api_key=dc6zaTOxFJmzC&q=${encodeURIComponent(query)}&limit=5`;
  try {
    console.log("Fetching Giphy video search via public API key...");
    const res = await fetch(url);
    const data = await res.json();
    console.log("Success! Status:", res.status);
    if (data.data && data.data.length > 0) {
      console.log("First gif MP4 URL:", data.data[0].images?.original?.mp4);
    } else {
      console.log("No data found, keys might be different. Let's try another public key.");
    }
  } catch(e) {
    console.error("Failed Giphy API:", e.message);
  }
}
run();
