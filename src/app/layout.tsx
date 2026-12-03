import type { Metadata } from "next";
import "./globals.css";
import { themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "R&D · Nghiên cứu và phát triển sản phẩm",
  description: "Traffic Facebook Page, hiệu quả sản phẩm theo hashtag mã SP",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: data-theme được script đặt trước khi React hydrate
    <html lang="vi" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* RSC <script>: chạy trước paint, không qua next/script (Client Component — React 19 cảnh báo) */}
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
