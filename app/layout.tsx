import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forensic Face Reconstruction AI",
  description: "AI-Powered tool for reconstructing blurred or partial faces",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
