import { CHECKER, DISCORD, VERDICT, chapters } from "./content.js";
const ext = `target="_blank" rel="noopener"`;

const tweak = (t, i) => `
        <article class="tweak" data-step="${i}">
          <p class="verdict ${t.v}"><i aria-hidden="true"></i>${VERDICT[t.v]}</p>
          <h3>${t.title}</h3>
          <p class="what">${t.text}</p>
          <dl>
            <div><dt>Helps</dt><dd>${t.helps}</dd></div>
            <div><dt>Risk</dt><dd>${t.risk}</dd></div>
            <div><dt>Undo</dt><dd>${t.undo}</dd></div>
          </dl>
          <a class="source" href="${t.src[1]}" ${ext}>Source: ${t.src[0]}</a>
        </article>`;

const compare = (id, alt, w = 960, h = 720) => `
        <div class="compare" data-compare>
          <img src="stills/${id}-after.webp" alt="${alt}, clean" width="${w}" height="${h}" loading="lazy" decoding="async">
          <img class="was" src="stills/${id}-before.webp" alt="${alt}, covered in dust" width="${w}" height="${h}" loading="lazy" decoding="async">
          <input type="range" min="0" max="100" value="50" aria-label="Compare before and after">
        </div>`;

export const html = {
  DISCORD, CHECKER,
  PARTNAV: chapters.map(c => `<li><a href="#${c.id}">${c.name}</a></li>`).join(""),
  CHAPTERS: chapters.map(c => `
      <section class="chapter" id="${c.id}" aria-labelledby="${c.id}-h">
        <h2 id="${c.id}-h">${c.name}</h2>${compare(c.id, c.alt[0].toUpperCase() + c.alt.slice(1))}
        <div class="tweaks">${c.tweaks.map(tweak).join("")}
        </div>
      </section>`).join("\n"),
  FINALCOMPARE: compare("pc", "The whole gaming PC", 1280, 800),
};
