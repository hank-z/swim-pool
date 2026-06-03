import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "游泳池学员管理",
  description: "游泳池学员课程管理系统",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">
        <nav className="bg-blue-600 text-white p-4 shadow-md">
          <div className="max-w-4xl mx-auto">
            <a href="/" className="text-xl font-bold">🏊 游泳池学员管理</a>
          </div>
        </nav>
        <main className="max-w-4xl mx-auto p-4">{children}</main>
      </body>
    </html>
  );
}