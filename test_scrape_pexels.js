import fetch from "node-fetch";

async function run() {
  const query = "space galaxy";
  // Search URL on Pexels
  const url = `https://www.pexels.com/search/videos/${encodeURIComponent(query)}/`;
  try {
    console.log("Fetching Pexels video search HTML...");
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      }
    });
    const html = await res.text();
    console.log("Status:", res.status, "HTML length:", html.length);
    
    // Look for video URLs (which usually look like: h_720, h_1080, h_640, or are embedded in a source element)
    // Let's look for video sources
    const videoMatches = [...html.matchAll(/https:\/\/player\.vimeo\.com\/external\/[^\s"']+/g)];
    const mp4Matches = [...html.matchAll(/https:\/\/videos\.pexels\.com\/video-files\/[^\s"']+/g)];
    
    console.log("Vimeo external matches found:", videoMatches.length);
    console.log("Pexels direct mp4 matches found:", mp4Matches.length);
    
    if (mp4Matches.length > 0) {
      console.log("First direct MP4 url:", mp4Matches[0][0]);
    } else if (videoMatches.length > 0) {
      console.log("First Vimeo url:", videoMatches[0][0]);
    } else {
      console.log("No video URLs found in raw HTML. Let's inspect some of the page lines.");
      const firstLines = html.split('\n').slice(0, 10).join('\n');
      console.log(firstLines);
    }
  } catch(e) {
    console.error("Failed Pexels scraping:", e.message);
  }
}
run();
