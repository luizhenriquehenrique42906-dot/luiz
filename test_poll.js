import fetch from 'node-fetch';
async function run() {
  const url = `https://image.pollinations.ai/prompt/a%20cool%20cat?width=512&height=512&model=flux&nologo=true`;
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  const base64 = Buffer.from(buffer).toString('base64');
  console.log("Success! Base64 length:", base64.length);
}
run();
