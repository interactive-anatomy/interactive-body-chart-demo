/*
 * Interactive Body Chart - demo configuration.
 * Every option is described at https://www.humananatomyillustrations.com/docs/javascript.html
 *
 * Parts use the key "layer/part-id", for example "male-front/head".
 * tooltip: one line of plain text ("" = no tooltip; leave it out to show the part name in capitals).
 * action: "none" or "link" (with "url" and "newTab").
 */

var SITE = "https://www.humananatomyillustrations.com/";

// Chart 1: Male Front and Female Front, with a layer switcher.
window.BODY_CHART_CONFIG = {
  views: ["male-front", "female-front"],
  defaultView: "male-front",
  showSwitcher: true,
  switcherStyle: "icons",
  switcherPosition: "top",
  tooltips: true,
  maxWidth: 480,
  align: "center",
  credit: true,
  theme: {
    hover: "#1e6fd9",
    hoverOpacity: 0.4,
    active: "#0b4aa2",
    activeOpacity: 0.65,
    stroke: "#1e6fd9",
    accent: "#1e6fd9"
  },
  parts: {
    "male-front/head": { tooltip: "Head: skull, face and scalp", action: "link", url: SITE, newTab: true },
    "male-front/chest": { tooltip: "Chest (thorax)", action: "link", url: SITE, newTab: true, hover: "#00897b" },
    "male-front/abdomen": { tooltip: "Abdomen: always highlighted", fill: "#ff9800", fillOpacity: 0.25, hover: "#ff9800" },
    "male-front/knee-l": { tooltip: "Left knee", action: "link", url: SITE, newTab: true },
    "male-front/knee-r": { tooltip: "Right knee", action: "link", url: SITE, newTab: true },
    "female-front/head": { tooltip: "Head: skull, face and scalp", action: "link", url: SITE, newTab: true },
    "female-front/chest": { tooltip: "Chest", action: "link", url: SITE, newTab: true },
    "female-front/abdomen": { tooltip: "Abdomen", action: "link", url: SITE, newTab: true }
  }
};

// Chart 2: Female Front only (the switcher hides itself when a chart has one layer).
window.FEMALE_CHART_CONFIG = {
  views: ["female-front"],
  credit: true,
  maxWidth: 300,
  align: "center",
  parts: {
    "female-front/shoulder-l": { tooltip: "Left shoulder" },
    "female-front/shoulder-r": { tooltip: "Right shoulder" },
    "female-front/hand-l": { tooltip: "Left hand" },
    "female-front/hand-r": { tooltip: "Right hand" }
  }
};
