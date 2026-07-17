import fetch from "node-fetch";

async function test() {
  const query = "galaxy space filetype:video";
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  console.log("Hits raw JSON with filetype:video:");
  console.log(JSON.stringify(data.query?.search, null, 2));
}
test();
