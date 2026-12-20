import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import StoreProvider from "@/components/StoreProvider";
import CartProvider from "@/components/CartProvider";
import Navbar from "@/components/Navbar";
import Background from "@/components/Background";
import Footer from "@/components/Footer";

export const metadata = { title: "ShopMind AI", description: "Multi-store shopping with AI agents" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <StoreProvider>
            <CartProvider>
              <Background />
              <Navbar />
              <main className="relative mx-auto max-w-6xl px-4 py-8 md:py-10">{children}</main>
              <Footer />
            </CartProvider>
          </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
