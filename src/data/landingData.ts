import type { RitualStep, StripTemplate } from "../types/landing";

export const RITUAL_STEPS: RitualStep[] = [
  {
    number: "01",
    title: "Make yourself a booth",
    subtitle: "One link, two little worlds",
    description:
      "Create your private photobooth and send the invitation link to your favorite person. No complicated setup. Just open the booth and get ready to make a memory.",
    detail: "PRIVATE ROOM · ONE SHARED LINK",
  },
  {
    number: "02",
    title: "Strike a pose, wherever you are",
    subtitle: "Different places, same moment",
    description:
      "Capture your moments together from two different places. Both cameras join the fun, so every frame becomes part of one shared photo session.",
    detail: "DUAL CAMERA · 4-CUT SEQUENCE",
  },
  {
    number: "03",
    title: "Keep the little things forever",
    subtitle: "Your moments, printed in time",
    description:
      "Choose your favorite photo strip, add your own analog-inspired style, and save a little piece of the moment you shared.",
    detail: "ANALOG-INSPIRED · DIGITAL KEEPSAKE",
  },
];

export const STRIP_TEMPLATES: StripTemplate[] = [
  {
    id: "classic-ivory",
    name: "Classic Film",
    edition: "Edition 01 · Original Print",
    description:
      "Inspired by timeless photo booth prints. Warm ivory paper, subtle details, and clean typography make every captured moment feel like a vintage keepsake.",
    paperBg: "#F0E8D8",
    frameBorder: "#E5D8C5",
    inkColor: "#29251F",
    mutedInkColor: "#948879",
    accentColor: "#D9533D",
    layout: "vertical-4",
    aspectNote: "1 × 4 Vertical Strip · 2:6 Ratio",
  },
  {
    id: "burgundy-velvet",
    name: "Darkroom Red",
    edition: "Edition 02 · After Hours",
    description:
      "A bold darkroom-inspired print with deep burgundy tones, warm cream details, and a little nostalgic attitude.",
    paperBg: "#71352F",
    frameBorder: "#4B2925",
    inkColor: "#F0E8D8",
    mutedInkColor: "#E98570",
    accentColor: "#E8BB52",
    layout: "vertical-4",
    aspectNote: "1 × 4 Vertical Strip · 2:6 Ratio",
  },
  {
    id: "dusty-rose",
    name: "Sunday Postcard",
    edition: "Edition 03 · Postcard Series",
    description:
      "A playful postcard-inspired composition with soft dusty tones and a nostalgic printed-paper feeling. Made for the moments worth keeping close.",
    paperBg: "#F7F1E7",
    frameBorder: "#7894A1",
    inkColor: "#29251F",
    mutedInkColor: "#71352F",
    accentColor: "#D9533D",
    layout: "grid-2x2",
    aspectNote: "2 × 2 Postcard · 4:5 Ratio",
  },
  {
    id: "charcoal-contact",
    name: "35mm Contact Sheet",
    edition: "Edition 04 · Film Archive",
    description:
      "A tribute to analog film contact sheets. Darkroom black paper, understated film markings, and crisp details inspired by the photography archive.",
    paperBg: "#29251F",
    frameBorder: "#625A50",
    inkColor: "#F0E8D8",
    mutedInkColor: "#7894A1",
    accentColor: "#E8BB52",
    layout: "grid-2x2",
    aspectNote: "2 × 2 Contact Sheet · 4:5 Ratio",
  },
];
