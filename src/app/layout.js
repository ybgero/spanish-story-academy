import { Inter, Playfair_Display } from "next/font/google";
import { AuthProvider } from "../context/auth-context";
import { LanguageProvider } from "../context/language-context";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata = {
  title: "Spanish with Shammi - Premium Story Academy",
  description: "Learn Spanish through storytelling, active conversation, and personalized support from Shammi, native speaker with 10 years experience. Custom curriculum optimized for English and Indian learners.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-300 font-sans">
        <AuthProvider>
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
