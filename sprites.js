// The thumbnail layers share a 24-pixel grid. Keep each step a whole pixel,
// including the cropped eye previews and the wider shoulders of broad heroes.
const fringe = [
  [
    "          ##    ###",
    "       ###++####+s#",
    "     ##+++++o+++s#",
    "   ##+oo+++oo++++s##",
    "  #+oo++ooo++++++ss#",
    " #++o++++++++ss+++ss#",
    " #+++++++ss##sss+++s#",
    "#s++++ss##   ##ss++s#",
    "#sss####       ##s+s#",
    " #s#             #ss#",
    " #s#              ##",
    "  #",
  ],
  [
    "    ###  ####  ###",
    "  ##+oo##+ooo##+oo##",
    " #+oo++#++oo++#++o+s#",
    " #++s+++++s++++++ss+#",
    "##ss++ooo++s++oo++ss##",
    "#+oo++o++++++o+++so+s#",
    "#o++s++++ss#++ss+++ss#",
    " #ss#ss#ss# ###ss#ss#",
    "#+os#######    ###+ss#",
    "#++s#            #+ss#",
    " #ss#             #s#",
    "  ##               #",
  ],
  [
    "       ########",
    "     ##++oooo++##",
    "    #++oo+++++++s#",
    "   #++o++++s++o++s#",
    "  #++o+++ss#s++o++s#",
    "  #+o+++ss# #s++++s#",
    " #++++ss##   #s++++s#",
    " #+++s##      #ss++s#",
    " #++s#          #s+s#",
    " #+s#            #ss#",
    " #+s#            #+s#",
    " #+s#            #+s#",
    " #+s#            #+s#",
    " #+s#            #+s#",
    " #+s#            #+s#",
    " #+ss#          #s++s#",
    "#++ss#          #ss++#",
    "#+ss#            #ss+#",
    " ###              ###",
  ],
  [
    "        ######",
    "       #++oo+s#",
    "      #+oo+++ss#",
    "      #++++ssss#",
    "       #ssssss#",
    "      ##======##",
    "    ##++oo++o+++##",
    "   #++oo+++s+++o+s#",
    "  #++o+++ss#s+++++s#",
    "  #++++ss#  ##ss++s#",
    "  #++ss##     ##s+s#",
    "  #ss##         #ss#",
    "  #s#            #s#",
    "   #              #",
  ],
  [
    "      ##########",
    "    ##+oo+oo++++##",
    "   #+oo+++++++s++s#",
    "  #+++++++++s##sss#",
    "  #++ss######  ##ss#",
    "  #ss##          #s#",
    "  #s#            #s#",
    "   #              #",
  ],
];
const eyePatterns = [
  [" ## ", "#wi#", "#ii#", "#ll#", " ## "],
  ["####", " #w#", " #i#", "  # "],
  ["##  ", " #w#", " #i#", "  ##"],
];
const jaws = [
  [8, 9, 9, 9, 9, 9, 8, 7, 5, 3],
  [8, 8, 8, 8, 8, 8, 8, 7, 6, 4, 2],
  [9, 9, 9, 9, 9, 9, 9, 9, 8, 5],
];
const ink = "#2b1631";
function shade(hex, light, fraction) {
  const channels = [1, 3, 5].map((i) =>
    Math.round(
      parseInt(hex.slice(i, i + 2), 16) * (1 - fraction) +
        parseInt(light.slice(i, i + 2), 16) * fraction,
    ),
  );
  return "rgb(" + channels.join(",") + ")";
}

export function sprite(a, { skin, hair, iris, scarf }, field) {
  const full = field === "build",
    eyesOnly = field === "shape";
  const canvas = document.createElement("canvas");
  canvas.width = full ? 28 : eyesOnly ? 18 : 24;
  canvas.height = full ? 43 : eyesOnly ? 9 : 24;
  const ctx = canvas.getContext("2d");
  ctx.translate(full ? 2 : eyesOnly ? -3 : 0, eyesOnly ? -9 : 0);
  const shadow = shade(skin, "#8e2f3e", 0.33),
    dark = shade(hair, ink, 0.55);
  const palette = {
    "#": ink,
    "+": hair,
    s: dark,
    o: shade(hair, "#ffc56f", 0.42),
    "=": scarf,
    w: "#fff9d8",
    i: iris,
    l: shade(iris, "#fff6b5", 0.35),
  };
  function rect(color, x, y, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function center(color, y, r, h = 1) {
    rect(color, 12 - r, y, r * 2, h);
  }
  function stamp(rows, x, y, flip = false) {
    rows.forEach((row, j) =>
      [...row].forEach((letter, i) => {
        if (letter !== " ")
          rect(palette[letter], flip ? 23 - x - i : x + i, y + j);
      }),
    );
  }
  if (full) {
    const half = [7, 6, 9, 8][a.build],
      belt = [30, 31, 30, 29][a.build],
      foot = [40, 42, 40, 38][a.build];
    const trim = shade(scarf, ink, 0.43);
    for (const side of [-1, 1]) {
      const x = side < 0 ? 12 - half : 13,
        arm = side < 0 ? 9 - half : 11 + half;
      rect(ink, x, 31, half - 1, foot - 30);
      rect("#52506a", x + 1, 32, half - 3, foot - 35);
      rect(ink, x + (side < 0 ? -1 : 0), foot - 3, half, 4);
      rect("#965236", x + 1, foot - 4, half - 3, 2);
      rect("#663738", x + (side < 0 ? 0 : 1), foot - 2, half - 2, 2);
      rect(ink, arm, 23, 4, belt - 21);
      rect("#e7a265", arm + 1, 24, 2, 4);
      rect(scarf, arm + 1, 26, 2, 2);
      rect(skin, arm + 1, belt - 1, 2, 2);
    }
    center(ink, 21, half, 13);
    center("#cb7953", 22, half - 1, 11);
    center("#ffe0a1", 22, half - 2, 10);
    for (let i = 0; i < 7; i++) rect("#884336", 15 - i, belt - 7 + i, 2);
    center("#5e3040", belt - 1, half - 1, 2);
    center("#ffbd3f", belt - 1, 2, 2);
    center(ink, 20, 6, 5);
    center(trim, 20, 5, 4);
    center(scarf, 21, 5, 2);
  }
  const jaw = jaws[a.face];
  const chin = 11 + jaw.length;
  // Ears, skull and jaw.
  center(ink, 13, 11, 4);
  center(shadow, 14, 10, 2);
  const widths = [4, 6, 7, 8, 8, 8, ...jaw];
  widths.forEach((r, i) => center(ink, 5 + i, r));
  widths.slice(1, -1).forEach((r, i) => {
    const y = i + 6,
      half = Math.min(r - 1, widths[i], widths[i + 2]);
    center(shadow, y, half);
    if (y < chin - 2) rect(skin, 12 - half, y, half * 2 - 1);
  });
  if (eyesOnly) center(skin, 9, 9, 9);
  else if (a.style !== 5) {
    stamp(fringe[a.style], 1, [2, 2, 3, 0, 5][a.style]);
  }
  for (const flip of [false, true]) {
    const x = flip ? 14 : 6;
    rect(dark, x, 10, 3);
    if (a.shape === 2) rect(dark, flip ? 13 : 9, 11, 2);
    stamp(eyePatterns[a.shape], 6, a.shape === 0 ? 12 : 13, flip);
    if (eyesOnly) continue;
    if (a.detail === 1) {
      const brown = shade(skin, ink, 0.52);
      rect(brown, x, 17);
      rect(brown, x + 2, 17);
      rect(brown, x + 1, 18);
    }
    if (a.detail === 2) rect("#f68576", x, 17, 3);
  }
  if (eyesOnly) return canvas.toDataURL();
  if (a.detail === 3) {
    rect("#a84242", 17, 16, 1, 2);
    rect("#a84242", 16, 18, 1, 2);
  }
  if (a.detail === 4) {
    [7, 7, 6, 6, 5, 3].forEach((r, i) => {
      center(ink, 17 + i, r);
      center(i > 3 ? dark : hair, 17 + i, r - 1);
    });
    center(skin, 17, 4);
    center(shadow, 18, 3);
  }
  rect(ink, 10, 18);
  rect(ink, 13, 18);
  rect(ink, 11, 19, 2);
  return field ? canvas.toDataURL() : canvas.toDataURL("image/webp", 1);
}
