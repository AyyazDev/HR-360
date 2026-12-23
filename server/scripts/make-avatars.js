import fs from "fs";

const backs = ["#d7f2e3", "#dbe9fb", "#fde8d0", "#eadffa", "#fbdde3", "#d6f0f2"];
const skins = ["#f1c7a5", "#e0ac84", "#c98e66", "#f6d3b8"];
const hairs = ["#1f1b1a", "#3a2a20", "#5a3a26", "#151515"];
const shirts = ["#20ae64", "#2274c9", "#d9840b", "#6f56c9", "#c2415a", "#0f766e"];
const out = new URL("../../dashboard/public/images/team/", import.meta.url);

for (let i = 0; i < 16; i++) {
  const long = i % 2 === 1; // long or short hair
  const hair = hairs[i % hairs.length];
  const skin = skins[(i * 3) % skins.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
<rect width="240" height="180" fill="${backs[i % backs.length]}"/>
${long ? `<path d="M76 76c0-62 88-62 88 0l8 62H68z" fill="${hair}"/>` : ""}
<path d="M52 180c4-70 132-70 136 0z" fill="${shirts[(i + 2) % shirts.length]}"/>
<rect x="108" y="108" width="24" height="28" rx="10" fill="${skin}"/>
<ellipse cx="120" cy="82" rx="36" ry="41" fill="${skin}"/>
<path d="M83 80c-4-58 78-58 74 0-10-24-22-28-36-28s-30 8-38 28z" fill="${hair}"/>
<circle cx="106" cy="84" r="4" fill="#2b2b2b"/><circle cx="134" cy="84" r="4" fill="#2b2b2b"/>
<path d="M105 101q15 13 30 0" stroke="#8a3f33" stroke-width="4" fill="none" stroke-linecap="round"/>
${!long && i % 4 === 2 ? `<path d="M90 96c6 40 54 40 60 0 0 26-10 36-30 36s-30-10-30-36z" fill="${hair}"/>` : ""}
</svg>`;
  fs.writeFileSync(new URL(`${i + 1}.svg`, out), svg);
}
