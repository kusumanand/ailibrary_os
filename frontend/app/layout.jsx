import './globals.css';
import { BranchProvider } from '../context/BranchContext';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: 'LIBRARICORE — Autonomous Multi-Tenant Library Operating System',
  description: 'Next-generation autonomous library operating system empowering academic universities, public networks, and corporate archives.',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'LIBRARICORE — Autonomous Library Operating System',
    description: 'Autonomous multi-tenant library operating system with AI cataloging, circulation, and telemetry.',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'LIBRARICORE Brand Logo' }],
    type: 'website',
  },
};

// Runs before paint on every page (not just the landing page) so the
// correct theme is applied immediately, avoiding a flash of the wrong theme
// when a user lands directly on /login or /dashboard.
const themeInitScript = `
  (function () {
    try {
      var saved = localStorage.getItem('ai-library-theme');
      if (saved !== 'light') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body suppressHydrationWarning>
        <BranchProvider>
          {children}
        </BranchProvider>
      </body>
    </html>
  );
}
