import fetch from "node-fetch";

// Simulated basic Portuguese-to-English keywords mapping
function extractKeywords(prompt) {
  const low = prompt.toLowerCase();
  let keywords = "nature waterfall";
  if (low.includes("espaço") || low.includes("galaxia") || low.includes("universo") || low.includes("estrela")) {
    keywords = "galaxy space";
  } else if (low.includes("gato") || low.includes("cachorro") || low.includes("animal")) {
    keywords = "animal play";
  } else if (low.includes("cidade") || low.includes("rua") || low.includes("carro")) {
    keywords = "city traffic street";
  } else if (low.includes("mar") || low.includes("praia") || low.includes("oceano")) {
    keywords = "ocean waves beach";
  } else {
    // Basic extraction
    keywords = prompt.replace(/[^\w\s]/g, "");
  }
  return keywords;
}

async function fetchVideoUrlFromWikimedia(prompt) {
  const keywords = extractKeywords(prompt);
  console.log("Extracted Keywords:", keywords);
  
  // Try search 1: with keywords and specific filetypes/video namespace 6
  const query = `${keywords}`;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&format=json&origin=*`;
  
  try {
    const res = await fetch(url);
    const data = await res.json();
    const hits = data.query?.search || [];
    console.log(`Found ${hits.length} total files matching namespace 6.`);
    
    // Filter files that are videos (.webm, .mp4, .ogv, .ogg)
    const videoHits = hits.filter(h => {
      const title = h.title.toLowerCase();
      return title.endsWith(".webm") || title.endsWith(".mp4") || title.endsWith(".ogv") || title.endsWith(".ogg");
    });
    
    console.log(`Found ${videoHits.length} matching video extensions.`);
    
    if (videoHits.length > 0) {
      const bestHit = videoHits[0].title;
      console.log("Best hit file title:", bestHit);
      
      const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(bestHit)}&prop=imageinfo&iiprop=url&format=json&origin=*`;
      const infoRes = await fetch(infoUrl);
      const infoData = await infoRes.json();
      const pages = infoData.query?.pages;
      const pageId = Object.keys(pages)[0];
      const directUrl = pages[pageId].imageinfo?.[0]?.url;
      return directUrl;
    }
  } catch (e) {
    console.error("Search failed:", e.message);
  }
  return null;
}

async function test() {
  const videoUrl = await fetchVideoUrlFromWikimedia("Vídeo de galáxia no espaço sideral");
  console.log("Direct video link found:", videoUrl);
}
test();
