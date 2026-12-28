const { existsSync, writeFileSync } = require("fs");
const { join } = require("path");
const { author } = require("../package.json");

const DESKTOP = "Users/Public/Desktop";

// Nur Seiten, die auch ohne den Desktop im Laptop etwas zeigen
const SEITEN = [
  { bilder: ["screenshot.png"], pfad: "" },
  { bilder: [], pfad: "ueber-mich/" },
  {
    bilder: ["Logo.webp", "Mikroskop.webp", "Platine durchs Mikroskop.webp"],
    pfad: `${DESKTOP}/Humboldt-Universität zu Berlin/Fachschaft Medienwissenschaft/index.html`,
  },
  {
    bilder: ["Plakat 2025.webp", "Plakat HU am I zwei.webp"],
    pfad: `${DESKTOP}/HU am I/index.html`,
  },
];

const adresse = (pfad) => `${author.url}/${encodeURI(pfad)}`;

// Umbenannte Dateien sollen hier auffallen und nicht erst bei Google
const pruefe = (datei) => {
  if (!existsSync(join("public", datei))) {
    throw new Error(`Sitemap: ${datei} fehlt`);
  }
};

const eintraege = SEITEN.map(({ bilder, pfad }) => {
  const ordner = pfad.slice(0, pfad.lastIndexOf("/") + 1);
  const dateien = bilder.map((bild) => `${ordner}${bild}`);

  dateien.forEach(pruefe);
  if (pfad) pruefe(pfad);

  const bildliste = dateien
    .map(
      (datei) =>
        `<image:image><image:loc>${adresse(datei)}</image:loc></image:image>`
    )
    .join("");

  return `<url><loc>${adresse(pfad)}</loc>${bildliste}</url>`;
});

writeFileSync(
  "public/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${eintraege.join("")}</urlset>`
);

writeFileSync(
  "public/robots.txt",
  `User-agent: *\nAllow: /\n\nSitemap: ${author.url}/sitemap.xml\n`
);
