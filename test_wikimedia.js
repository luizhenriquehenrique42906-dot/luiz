import fetch from "node-fetch";

async function run() {
  const query = "space galaxy filetype:video";
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&format=json&origin=*`;
  try {
    console.log("Fetching Wikimedia Commons search results...");
    const res = await fetch(url);
    const data = await res.json();
    console.log("Success! Status:", res.status);
    console.log("Search items:", data.query?.search?.length);
    if (data.query?.search && data.query.search.length > 0) {
      const firstTitle = data.query.search[0].title;
      console.log("First hit title:", firstTitle);
      
      // Now let's fetch the actual file info / direct video URL
      const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(firstTitle)}&prop=imageinfo&iiprop=url&format=json&origin=*`;
      const infoRes = await fetch(infoUrl);
      const infoData = await infoRes.json();
      const pages = infoData.query?.pages;
      const pageId = Object.keys(pages)[0];
      const videoDirectUrl = pages[pageId].imageinfo?.[0]?.url;
      console.log("Direct video link:", videoDirectUrl);
    }
  } catch(e) {
    console.error("Wikimedia API failed:", e.message);
  }
}
run();
