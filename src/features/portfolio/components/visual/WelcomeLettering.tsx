const lines = ["Welcome", "to my", "Portfolio", "Website"] as const;
const welcomeText = "Welcome to my Portfolio Website";
const glyphSizes = {
  b: [108, 137],
  c: [109, 126],
  e: [103, 135],
  f: [80, 138],
  i: [31, 149],
  l: [60, 139],
  m: [173, 173],
  o: [86, 125],
  p: [91, 143],
  r: [132, 156],
  s: [94, 137],
  t: [85, 137],
  w: [155, 122],
  y: [153, 178]
} as const;

function GlyphLine({ text }: { text: string }) {
  return (
    <span className="welcome-lettering__line">
      {Array.from(text, (character, index) => {
        if (character === " ") {
          return (
            <span
              key={`space-${index}`}
              className="welcome-lettering__space"
              aria-hidden="true"
            />
          );
        }

        const [width, height] = glyphSizes[character.toLowerCase() as keyof typeof glyphSizes];
        return (
          <img
            key={`${character}-${index}`}
            className="welcome-lettering__glyph"
            src={`/images/welcome-glyphs/${character.toLowerCase()}.png`}
            width={width}
            height={height}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
        );
      })}
    </span>
  );
}

export function WelcomeLettering({ className = "" }: { className?: string }) {
  return (
    <span
      className={`welcome-lettering ${className}`.trim()}
      aria-hidden="true"
      data-welcome-text={welcomeText}
    >
      {lines.map((line) => (
        <GlyphLine key={line} text={line} />
      ))}
    </span>
  );
}

export { welcomeText };
