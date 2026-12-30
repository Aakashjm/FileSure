import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FileSure — Company Search",
  description:
    "Search synthetic Indian company records by current name, former name, or CIN with intelligent typo handling and disambiguation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
