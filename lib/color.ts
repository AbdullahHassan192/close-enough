export interface ColorTarget {
  hue: number;
  saturation: number;
  lightness: number;
}

export function createColorTarget(): ColorTarget {
  return {
    hue: Math.floor(Math.random() * 360),
    saturation: 45 + Math.floor(Math.random() * 46),
    lightness: 32 + Math.floor(Math.random() * 37),
  };
}

function toRgb({ hue, saturation, lightness }: ColorTarget) {
  const light = lightness / 100;
  const chroma = (saturation / 100) * Math.min(light, 1 - light);

  // The same rounded sRGB values drive the swatches and the comparison.
  return [0, 8, 4].map((offset) => {
    const sector = (offset + hue / 30) % 12;
    const channel = light - chroma * Math.max(-1, Math.min(sector - 3, 9 - sector, 1));
    return Math.round(channel * 255);
  });
}

export function colorToHex(color: ColorTarget): string {
  return `#${toRgb(color).map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function toOklab(color: ColorTarget) {
  const [red, green, blue] = toRgb(color).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });

  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);

  return {
    lightness: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

export function scoreFromColorDifference(target: ColorTarget, guess: ColorTarget): number {
  const expected = toOklab(target);
  const actual = toOklab(guess);
  const distance = Math.hypot(expected.lightness - actual.lightness, expected.a - actual.a, expected.b - actual.b);
  return Math.max(0, Math.round(100 * (1 - distance / 0.4)));
}
