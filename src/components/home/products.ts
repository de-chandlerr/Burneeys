export const categories = [
  "Time & Motion",
  "Light & Glow",
  "Desk Gadgets",
  "Sound Reactive",
  "Fun & Quirky",
  "Experimental Tech",
];
export const products = [
  {
    id: "clock",
    title: "Hollow Clock",
    lines: ["Time.", "Reimagined."],
    description:
      "A ring-shaped clock with floating hands. This preview follows the local time on your device.",
    groups: [categories[0], categories[2]],
  },
  {
    id: "hourglass",
    title: "LED Hourglass",
    lines: ["Watch time", "flow."],
    description:
      "Amber points of light trickle between two diamond displays. The animation illustrates the effect rather than measuring time.",
    groups: [categories[0], categories[1], categories[2]],
  },
  {
    id: "visualizer",
    title: "Sound Visualizer",
    lines: ["See what", "you hear."],
    description:
      "A colourful display that turns sound into columns of light. These sample bars are animated without using your microphone.",
    groups: [categories[1], categories[3]],
  },
];
