
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agent Assignment System",
  description: "Smart Agent Assignment Management System",
};

const navigation = [
  { name: "Dashboard", href: "/" },
  { name: "Agents", href: "/agents" },
  { name: "Requests", href: "/requests" },
  { name: "Assignments", href: "/assignments" },
];

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-gray-100 text-gray-900">
        <div className="flex min-h-screen flex-col md:flex-row">

          {/* Sidebar */}
          <aside className="w-full shrink-0 bg-slate-900 p-4 text-white md:w-64 md:p-6">
            <h1 className="text-xl font-bold mb-8">
              Agent Assignment
            </h1>

           <nav className="grid grid-cols-1 gap-2">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-lg px-4 py-3 text-gray-300 hover:bg-slate-700 hover:text-white transition"
                >
                  {item.name}
                </Link>
              ))}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="min-w-0 flex-1 p-4 md:p-6">
            {children}
          </main>

        </div>
      </body>
    </html>
  );
}
