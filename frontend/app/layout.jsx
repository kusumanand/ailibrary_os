import './globals.css';
import { BranchProvider } from '../context/BranchContext';

export const metadata = {
  title: 'LIBRARICORE — AI Powered Multi-Tenant Library Operating System',
  description: 'Next.js & Tailwind CSS SaaS Enterprise Library Management System',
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
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <BranchProvider>
          {children}
        </BranchProvider>
      </body>
    </html>
  );
}
