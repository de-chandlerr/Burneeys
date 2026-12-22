const fs = require("node:fs");
const path = require("node:path");
const changes = {
  "components/home/FeaturedProducts.module.css": [
    ["border: 1px solid #dddeee;", "border: none;"],
    ["box-shadow: 0 5px 18px #15134b08;", "box-shadow: none;"]
  ],
  "components/loading/Skeleton.module.css": [
    ["#e6eaf4 30%, #f4f7ff 47%, #e6eaf4 65%", "#f5f5f5 30%, #ffffff 47%, #f5f5f5 65%"],
    ["border: 1px solid #e2e5ee;", "border: none;"]
  ],
  "app/auth/AccountLoading.module.css": [
    ["--fill: #e6ebf5;", "--fill: #f5f5f5;"],
    ["1px solid #e4e8f2", "1px solid #e5e5e5"]
  ]
};
const pending = [];
for (const [file, edits] of Object.entries(changes)) {
  const location = path.join(__dirname, "src", file);
  const old = fs.readFileSync(location, "utf8");
  let css = old;
  for (const [from,to] of edits) {
    if (!css.includes(from) && !css.includes(to)) throw Error("Unexpected CSS in "+file+". No files changed.");
    css = css.replaceAll(from,to);
  }
  if (old !== css) pending.push([location,css]);
}
for (const [file,css] of pending) fs.writeFileSync(file,css);
console.log("Updated "+pending.length+" stylesheets.");
