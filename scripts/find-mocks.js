const fs = require("fs");
const path = require("path");

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(full));
    } else if (full.endsWith(".tsx") || full.endsWith(".ts")) {
      results.push(full);
    }
  });
  return results;
}

const files = walk("./placeflow/src");
const patterns = [/placeholder\.svg/, /dummy/i, /lorem ipsum/i, /fake/i, /mock-data/];

files.forEach(f => {
  const content = fs.readFileSync(f, "utf8");
  patterns.forEach(p => {
    if (p.test(content)) {
      console.log(`${f} -> ${p}`);
    }
  });
});
