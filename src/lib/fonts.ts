import localFont from "next/font/local";
export const inter = localFont({
  src: "./type/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--font-inter",
});
export const jetbrainsMono = localFont({
  src: "./type/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
});
export const editorial = localFont({
  src: "./type/instrument-serif-latin-400-italic.woff2",
  style: "italic",
  variable: "--editorial",
});
