import { Noto_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
const latin = Noto_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
// Marathi (Devanagari) Unicode support. Legacy-font text is NOT converted here.
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", display: "swap" });
export const metadata = {
    title: "Donation Admin (scaffold)",
    robots: { index: false, follow: false }, // internal tool: never indexed
};
// Emits <meta name="color-scheme" content="light dark"> to avoid a flash of the wrong theme.
export const viewport = { colorScheme: "light dark" };
export default function RootLayout({ children }) {
    return (<html lang="en" className={`${latin.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>);
}
