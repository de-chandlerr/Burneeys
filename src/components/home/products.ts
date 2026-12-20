export const categories = [
  "Home & Decor",
  "Desk Essentials",
  "Lights & Displays",
  "Fun & Gifts",
];
export const products = [
  {
    id: "clock",
    title: "Hollow Clock",
    lines: ["Time.", "Reimagined."],
    description:
      "A ring-shaped clock with floating hands. This preview follows the local time on your device.",
    groups: [categories[0], categories[1]],
  },
  {
    id: "hourglass",
    title: "LED Hourglass",
    lines: ["Watch time", "flow."],
    description:
      "Amber points of light trickle between two diamond displays. The animation illustrates the effect rather than measuring time.",
    groups: [categories[1], categories[2], categories[3]],
  },
  {
    id: "visualizer",
    title: "Sound Visualizer",
    lines: ["See what", "you hear."],
    description:
      "A colourful display that turns sound into columns of light. These sample bars are animated without using your microphone.",
    groups: [categories[0], categories[2], categories[3]],
  },
];
