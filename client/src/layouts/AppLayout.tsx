import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { ArrowUp } from "lucide-react";

export default function AppLayout() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 200);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <div className="app-layout">
      <header>{/* Songbook header */}</header>

      <main>
        <Outlet />
      </main>

      <footer>{/* mobile navigation */}</footer>

      {showScrollTop && (
        <button
          className="scroll-to-top"
          onClick={scrollToTop}
          aria-label="Scroll to top"
        >
          <ArrowUp size={22} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}
