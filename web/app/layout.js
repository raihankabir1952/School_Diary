import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import ConditionalLayout from "@/components/shared/ConditionalLayout";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: {
    default: "School Diary | Digital School Management",
    template: "%s | School Diary",
  },
  description:
    "School Diary is a digital school management platform connecting students, teachers, parents, and administrators.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Toaster
          position="top-center"
          richColors
          closeButton
          duration={2000}
        />

        {/* Suspense boundary: ConditionalLayout and dashboard layouts
            read usePathname(), which is only known at request time on
            dynamic routes (e.g. /dashboard/students/[studentId]). Static
            routes prerender inside this boundary unchanged. */}
        <Suspense fallback={null}>
          <ConditionalLayout>
            {children}
          </ConditionalLayout>
        </Suspense>
      </body>
    </html>
  );
}