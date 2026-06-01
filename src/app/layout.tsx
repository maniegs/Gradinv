import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Flipbook",
  description: "Portrait flipbook viewer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden bg-white text-neutral-900 antialiased">
        {children}
      </body>
    </html>
  );
}
