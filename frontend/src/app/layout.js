export const metadata = {
  title: 'Social Post Scheduler',
  description: 'Schedule and manage social media posts',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', margin: 0, background: '#f5f5f7' }}>
        {children}
      </body>
    </html>
  );
}
