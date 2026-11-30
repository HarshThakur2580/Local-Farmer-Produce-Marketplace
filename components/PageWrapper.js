import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AnnouncementBanner from '@/components/AnnouncementBanner';

export default function PageWrapper({ children }) {
  return (
    <div className="market-shell flex flex-col min-h-screen">
      <Navbar />
      <AnnouncementBanner />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
