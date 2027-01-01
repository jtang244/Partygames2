const paths = {
  edit: "M15 5l4 4M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z",
  sword: "M6 15L17 4l4-1-1 5L9 18m-6-5 8 8M7 17l-4 4",
  bag: "M4 19V10a8 8 0 0 1 16 0v9q0 2-2 2H6q-2 0-2-2M8 21v-7h8v7M9 8h6",

  board: "M3 3h18v18H3zM3 9h18M9 3v18m6-18v18M3 15h18",
  focus: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  dice: "M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M8 8h.3m7.7 0h.3M12 12h.3M8 16h.3m7.7 0h.3",
  build: "M2 10l10-8 10 8M5 9v12h14V9M10 21v-7h4v7",
  trade: "M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4",
  log: "M3 12a9 9 0 1 0 2-6l-2 3m0-6v6h6M12 7v5l3 2",
  cash: "M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.1m13.9 0h.1",

  people:
    "M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4a3 3 0 0 1 0 6M17 14q5 1 5 6",
  time: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  play: "M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1",
  sound: "M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8M19 5q6 7 0 14",
  mute: "M2 9h4l6-5v16l-6-5H2zM16 10l5 5m0-5-5 5",
  join: "M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M5 12h14M12 5v14",
  star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  back: "M20 12H4m7-7-7 7 7 7",
  rotate: "M4 11a8 8 0 1 1 2 7M4 4v7h7",
};
export const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="${k === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
export function sky() {
  let skyline = "";
  for (let i = 0; i < 42; i++) {
    let h = 28 + ((i * 79) % 104),
      x = i * 30;
    skyline += `<path fill="#68c4ee" d="M${x} 185v-${h}h7v-6h18v6h7v${h}Z"/>`;
    for (let j = 0; j < h - 10; j += 14)
      skyline += `<path stroke="#9de6ff" stroke-width="6" stroke-dasharray="5" d="M${x + 5} ${175 - j}h24"/>`;
  }
  return `<div class="sky"><svg class="landscape" viewBox="0 0 1260 220" preserveAspectRatio="none">${skyline}<path fill="#4bb7ed" d="M0 180h1260v40H0z"/><path stroke="#a9efff" stroke-width="3" stroke-dasharray="32 64" d="M10 194h1260M60 210h1220"/></svg>${[
    [1, 12, 13],
    [43, 30, 14],
    [82, 2, 15],
    [91, 37, 19],
    [22, 57, 10],
  ]
    .map(
      ([x, y, w]) =>
        `<svg class="cloud" style="left:${x}%;top:${y}%;width:${w}%;height:auto" viewBox="0 0 150 50"><path fill="white" d="M4 46Q-4 28 21 30Q30 10 51 20C61 -10 106 -2 105 24Q125 16 131 32Q151 32 148 46Z"/></svg>`,
    )
    .join("")}
 <svg class="balloon" viewBox="0 0 60 85"><path fill="#d48845" d="M23 69h14l-2 10H25Z"/><path fill="#ff5653" d="M24 65C-44 -19 104 -19 36 65Z"/><path fill="#fff3da" d="M26 65C-12 -18 72 -18 34 65Z"/><path fill="#ffae16" d="M29 65Q14 -32 31 65Z"/></svg></div>`;
}
export function home() {
  const card = (key, name, art, genre, tag) => `<section class="boxArt ${key}">
 ${key === "city" ? sky() : '<div class="dust" aria-hidden="true"></div>'}
 <h1 class="logo">${name}</h1>
 <div class="specs">${icon("people")}${key === "watch" ? "5–10" : "2–6"} players<i></i>${genre}</div>
 <img src="art/${art}" alt="">
 <p class="tag">${tag}</p>
 <div class="row"><button class="btn primary" data-a="play${key === "city" ? "" : ":" + key}">${icon("play")}Play now</button><button class="btn" data-a="help${key === "city" ? "" : ":" + key}">${icon("help")}How to play</button></div></section>`;
  return (
    `<div class="pickGame">
      <h2>Pick a game</h2>
      <label>${icon("people")}<select id="seats" aria-label="Filter by player count">
        <option value="">All group sizes</option>
        ${Array.from({ length: 9 }, (_, i) => `<option value="${i + 2}">${i + 2} players</option>`).join("")}
      </select></label>
    </div><div class="shelf">` +
    card(
      "city",
      "City <span>Tycoon</span>",
      "island.webp?v=3",
      "Property trading",
      "Buy blocks. Build towers. Own the city.",
    ) +
    card(
      "loot",
      "<span>Loot</span>bound",
      "loot.webp?v=10",
      "Dungeon adventure",
      "Kick down doors. Battle beasts. Grab loot.",
    ) +
    card(
      "watch",
      "Veil<span>watch</span>",
      "watch.webp",
      "Hidden roles",
      "Pick a crew. Guard the light. Trust nobody.",
    ) +
    "</div>"
  );
}
