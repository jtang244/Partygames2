import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { artwork, catalog } from "./catalog.js";
import { cards } from "./cards.js";
import { doorTypes } from "./doors.js";

test("Every distinct card has a unique illustration on a shipped sheet", () => {
  const names = new Set([...doorTypes, ...cards].map((c) => c.name));
  const pictures = new Set([...names].map(artwork));
  assert.equal(pictures.size, names.size);
  for (const picture of pictures) {
    const [, src, x, y] = picture.match(
      /url\((art\/cards\/\w+\.webp)\?v=\d+\);background-position:(\d+)% (\d+)%/,
    );
    assert(existsSync(new URL(src, import.meta.url)));
    for (const offset of [x, y])
      assert([0, 25, 50, 75, 100].includes(Number(offset)));
  }
});

test("The catalog keeps card effects behind the illustrated summary", () => {
  const html = catalog();
  assert.equal(
    html.match(/class="cardArt"/g).length,
    doorTypes.length + cards.length,
  );
  assert.doesNotMatch(html, /hunt from hand/i);
  assert.match(
    html,
    /Cold Forge<\/b><\/span><\/summary>.*Return your strongest item to hand\./,
  );
  assert.match(
    html,
    /Broad Sword<\/b><\/span><\/summary><div class="cardEffect">1 Hand · Female only · 400 GP/,
  );
});
