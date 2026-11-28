export interface FontDef {
  name: string;
  /** Full CSS font-family stack, including a fallback. */
  stack: string;
  /** Loaded from Google Fonts (via index.html). */
  google: boolean;
}

export const FONTS: FontDef[] = [
  { name: 'Arial', stack: 'Arial, Helvetica, sans-serif', google: false },
  { name: 'Inter', stack: "Inter, 'Helvetica Neue', Arial, sans-serif", google: true },
  { name: 'Roboto', stack: 'Roboto, Arial, sans-serif', google: true },
  { name: 'Open Sans', stack: "'Open Sans', Arial, sans-serif", google: true },
  { name: 'Lato', stack: 'Lato, Arial, sans-serif', google: true },
  { name: 'Montserrat', stack: 'Montserrat, Arial, sans-serif', google: true },
  { name: 'Poppins', stack: 'Poppins, Arial, sans-serif', google: true },
  { name: 'Playfair Display', stack: "'Playfair Display', Georgia, serif", google: true },
  { name: 'Merriweather', stack: 'Merriweather, Georgia, serif', google: true },
  { name: 'Oswald', stack: "Oswald, 'Arial Narrow', Arial, sans-serif", google: true },
  { name: 'Raleway', stack: 'Raleway, Arial, sans-serif', google: true },
  { name: 'Nunito', stack: 'Nunito, Arial, sans-serif', google: true },
  { name: 'Ubuntu', stack: 'Ubuntu, Arial, sans-serif', google: true },
  { name: 'Georgia', stack: 'Georgia, serif', google: false },
  { name: 'Times New Roman', stack: "'Times New Roman', Times, serif", google: false },
  { name: 'Courier New', stack: "'Courier New', Courier, monospace", google: false },
  { name: 'Bebas Neue', stack: "'Bebas Neue', Impact, 'Arial Narrow', sans-serif", google: true },
  { name: 'Dancing Script', stack: "'Dancing Script', 'Brush Script MT', cursive", google: true },
  { name: 'Pacifico', stack: "Pacifico, 'Brush Script MT', cursive", google: true },
  { name: 'Comic Sans MS', stack: "'Comic Sans MS', 'Comic Sans', cursive", google: false },
];

const byName = new Map(FONTS.map((f) => [f.name, f]));

/** CSS font-family value for a font name (falls back to the raw name). */
export function fontStack(name: string): string {
  return byName.get(name)?.stack ?? `'${name}', sans-serif`;
}

/** First family of a CSS font-family stack, without quotes. */
export function familyName(stack: string): string {
  const first = stack.split(',')[0] ?? stack;
  return first.trim().replace(/^['"]|['"]$/g, '');
}

const loading = new Map<string, Promise<void>>();

/** Makes sure a font is ready before it is measured/drawn on the canvas. */
export function ensureFont(name: string): Promise<void> {
  const cached = loading.get(name);
  if (cached) return cached;
  const p = (async () => {
    if (!('fonts' in document)) return;
    try {
      await Promise.all([
        document.fonts.load(`16px "${name}"`),
        document.fonts.load(`bold 16px "${name}"`),
        document.fonts.load(`italic 16px "${name}"`),
      ]);
    } catch {
      /* fallback font will be used */
    }
  })();
  loading.set(name, p);
  return p;
}
