const paths = {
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
const games = [
  ["city", "City Tycoon", "2–6", "20–40"],
  ["chess", "Chess", "2", "10–30"],
  ["ludo", "Ludo", "2–4", "15–30"],
  ["four", "Four in a Row", "2", "5–10"],
  ["check", "Checkers", "2", "10–20"],
  ["snakes", "Snakes & Ladders", "2–6", "10–20"],
  ["dice", "Dice Yacht", "2–6", "10–20"],
  ["flip", "Reversi", "2", "10–20"],
];
export function home() {
  return `<div class="library"><section class="hero">${sky()}<div class="feature">${icon("star")}Featured game</div>
 <h1 class="logo">City <span>Tycoon</span></h1><img src="art/island.webp" alt="Miniature city board with skyscrapers, dice and pawns">
 <p class="tag">Buy blocks. Build towers. Own the city.</p>
 <div class="specs">${icon("people")}2–6 players<i></i>${icon("time")}20–40 min</div>
 <div class="row"><button class="btn primary" data-a="play">${icon("play")}Play now</button><button class="btn" data-a="help">${icon("help")}How to play</button></div></section>
 <h2>Game library <span>8</span></h2><div class="grid">${games
   .map(([key, name, n, time], i) => {
     let el = i ? "article" : "button";
     return `<${el} class="card" ${i ? "" : 'data-a="play"'}><img src="art/${key}.webp" alt=""><strong class="badge ${i ? "" : "live"}">${i ? "Coming soon" : "Play now"}</strong><h3>${name}</h3><div class="details">${icon("people")}${n}<span>players</span> · ${icon("time")}${time} min</div></${el}>`;
   })
   .join("")}</div></div>`;
}
