import "./globals.css";

export const metadata = {
  title: "GRAND LINE PLAYER COMMUNITY",
  description: "玩家副本接單系統",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-TW">
      <body>{children}</body>
    </html>
  );
}
