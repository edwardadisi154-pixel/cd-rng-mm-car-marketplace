// Turns a listing's free-text colour ("Metallic grey", "Pearl White"...) into a paint colour for the 3D model.
const PAINTS: [RegExp, string][] = [
  [/black|ebony|onyx|obsidian/i, "#16181d"],
  [/white|ivory|pearl|glacier/i, "#e9ecef"],
  [/silver|platinum/i, "#b7bcc4"],
  [/grey|gray|graphite|gunmetal|titanium|slate|charcoal/i, "#5b616b"],
  [/red|maroon|burgundy|crimson|ruby/i, "#b3121f"],
  [/orange|copper/i, "#d0611f"],
  [/yellow|gold|mustard/i, "#d9a91c"],
  [/green|racing|emerald|olive|khaki/i, "#1f5a3d"],
  [/navy|dark blue|midnight/i, "#1a2a52"],
  [/blue|azure|cobalt|teal|turquoise/i, "#2457c5"],
  [/purple|violet|plum/i, "#4b2a6b"],
  [/brown|bronze|beige|sand|champagne/i, "#7a5a3a"],
];

export const DEFAULT_PAINT = "#3a3f48";

export function paintFor(colour: string | null | undefined): string {
  if (!colour) return DEFAULT_PAINT;
  for (const [re, hex] of PAINTS) if (re.test(colour)) return hex;
  return DEFAULT_PAINT;
}

/** Quick-pick colours for the admin form; each name maps to a paint above. */
export const COLOUR_SWATCHES = ["Black", "White", "Silver", "Grey", "Red", "Blue", "Navy", "Green", "Yellow", "Orange", "Brown", "Purple"];
