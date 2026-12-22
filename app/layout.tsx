import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClassRescue — College Timetable Disruption Recovery",
  description:
    "Describe what went wrong in everyday language. ClassRescue finds affected classes, repairs the timetable with zero clashes, and drafts student notices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fefce8] font-sans text-[#27200f] antialiased">
        {children}
      </body>
    </html>
  );
}
