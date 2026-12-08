import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AnnouncementBanner from '@/components/AnnouncementBanner';

export default function PageWrapper({ children, variant = 'default', backgroundLayer = null }) {
  const isGlass = variant === 'glass';

  return (
    <div className={`${isGlass ? 'glass-auth-page' : 'market-shell'} flex flex-col min-h-screen`}>
      {backgroundLayer}
      <Navbar variant={variant} />
      <AnnouncementBanner />
      <main className={isGlass ? 'relative z-10 flex-1 flex flex-col' : 'flex-1'}>{children}</main>
      {isGlass ? (
        <div className="relative z-10 border-t border-white/10">
          <Footer />
        </div>
      ) : (
        <Footer />
      )}
    </div>
  );
}
