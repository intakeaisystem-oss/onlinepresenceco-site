/* Works out where every point of a model goes, off the page's own thread, so a phone stays quick while a model loads. */
import { brainGroups, layoutBrain, brainShell } from "./brain.js";
onmessage = ({ data: { data, options, layout } }) => {
  const place = layoutBrain(data, brainGroups(data, "section", options), layout), shell = layout === "anatomy" ? brainShell() : null;
  postMessage({ place, shell });
};
