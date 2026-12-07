import path from "path";
import fs from "fs";
import { normalizePath } from "vite";

const root = path.resolve(__dirname, "..");
const watchedDirs = ["src/content", "src/templates", "src/html"].map(
  (dir) => `${normalizePath(path.resolve(root, dir))}/`,
);

function fillTemplate(template, data, source) {
  return template.replace(/\{\{(\w+)\}\}/g, (placeholder, key) => {
    if (data[key] === undefined) {
      throw new Error(`Field "${key}" missing in "${source}"`);
    }
    return data[key];
  });
}

function renderPhoto(image, template) {
  return fillTemplate(template, image, `image ${image.src}`);
}

function renderParagraph(lines) {
  return `<p>${lines.join("<br>")}</p>`;
}

export function htmlContent() {
  return {
    name: "html-content",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const htmlReplace = html.replace(
          /<!-- include:(.+?) -->/g,
          (match, file) => {
            const filePath = path.resolve(root, file.trim());

            if (!fs.existsSync(filePath))
              throw new Error(`HTML include not found: ${filePath}`);
            return fs.readFileSync(filePath, "utf8");
          },
        );

        const mediaPath = path.resolve(root, "src/content/media.json");
        const media = JSON.parse(fs.readFileSync(mediaPath, "utf8"));
        const photoTemplatePath = path.resolve(
          root,
          "src/templates/photo.html",
        );
        const photoTemplate = fs.readFileSync(photoTemplatePath, "utf8");
        const cardTemplatePath = path.resolve(root, "src/templates/card.html");
        const cardTemplate = fs.readFileSync(cardTemplatePath, "utf8");
        const mapPath = path.resolve(root, "src/content/maps.json");
        const map = JSON.parse(fs.readFileSync(mapPath, "utf8"));
        const mapTemplatePath = path.resolve(root, "src/templates/map.html");
        const mapTemplate = fs.readFileSync(mapTemplatePath, "utf8");
      

        const withCards = htmlReplace.replace(/<!-- card:(.+?) -->/g, (match, id) => {
          const card = media[id.trim()];

          if (!card) throw new Error(`Media not found: "${id}"`);

          let imagesHTML = card.images
            .map((image) => renderPhoto(image, photoTemplate))
            .join("");
          if (card.images.length > 1) {
            imagesHTML = `<div class="double-picture--container">${imagesHTML}</div>`;
          }

          const captionHTML = renderParagraph(card.caption);
          const textHTML = card.text
            .map((paragraph) => renderParagraph(paragraph))
            .join("");

          const cardParts = {
            innerClass: card.innerClass ? card.innerClass : "",
            images: imagesHTML,
            caption: captionHTML,
            text: textHTML,
          };

          return fillTemplate(cardTemplate, cardParts, `card ${id.trim()}`);

        });

        return withCards.replace(/<!-- map:(.+?) -->/g, (match, id) => {
          const mapData = map[id.trim()];

          if (!mapData) throw new Error(`Map not found: "${id}"`);

          return fillTemplate(mapTemplate, mapData, `map ${id.trim()}`);
        });

      },
    },
    handleHotUpdate(context) {
      const isWatched = watchedDirs.some((dir) => context.file.startsWith(dir));
      if (!isWatched) return;
      context.server.ws.send({ type: "full-reload" });
    },
  };
}
