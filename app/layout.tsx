import './globals.css';

export const metadata = {
  title: 'Devil Guddu',
  description: 'Devil Guddu AI project platform',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}