import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { StoreProvider } from '@/components/StoreProvider';
import { VehicleSelectorModal } from '@/components/VehicleSelectorModal';
import { CartDrawer } from '@/components/CartDrawer';

export const metadata: Metadata = {
  title: 'SELI SUZUKI AND BYD SPARE PARTS | Genuine, OEM & EV Components',
  description:
    'Official digital automotive spare-parts platform for Suzuki and BYD vehicles. Browse verified spare parts, EV and hybrid components, check compatibility by model and year, request price quotes, and order with Telegram support.',
  openGraph: {
    title: 'SELI SUZUKI AND BYD SPARE PARTS',
    description:
      'Specialized Suzuki and BYD spare parts, EV components, and accessories with verified vehicle compatibility.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans">
        <ThemeProvider>
          <StoreProvider>
            {children}
            <VehicleSelectorModal />
            <CartDrawer />
          </StoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
