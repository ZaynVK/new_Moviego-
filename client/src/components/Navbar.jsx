import React, { useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { X, Search, Menu, TicketPlus } from "lucide-react";
import { useClerk, UserButton, useUser } from "@clerk/clerk-react";
import { useAppContext } from "../context/AppContext";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [isDarkBackground, setIsDarkBackground] = useState(true);
  const navbarRef = useRef(null);

  const { user } = useUser();
  const { openSignIn } = useClerk();
  const navigate = useNavigate();
  const location = useLocation();

const { favoriteMovies } = useAppContext();

const navItems = [
  { name: "Home", path: "/" },
  { name: "Movies", path: "/movies" },
  { name: "Theaters", path: "/theaters" },
  { name: "Releases", path: "/releases" },
  ...(favoriteMovies.length > 0
    ? [{ name: "Favorites", path: "/favorite" }]
    : []),
];


  const handleMouseMove = (e) => {
    const rect = navbarRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  React.useEffect(() => {
    const updateNavTextTheme = () => {
      if (location.pathname !== "/") {
        setIsDarkBackground(false);
        return;
      }
      const darkHeroZone = window.innerHeight * 0.62;
      setIsDarkBackground(window.scrollY < darkHeroZone);
    };

    updateNavTextTheme();
    window.addEventListener("scroll", updateNavTextTheme, { passive: true });
    window.addEventListener("resize", updateNavTextTheme);
    return () => {
      window.removeEventListener("scroll", updateNavTextTheme);
      window.removeEventListener("resize", updateNavTextTheme);
    };
  }, [location.pathname]);

  const navTextClass = isDarkBackground
    ? "text-white hover:text-white after:bg-white"
    : "text-black hover:text-black after:bg-black";

  const navbarSurfaceClass = isDarkBackground
    ? "bg-white/12 border-white/20 shadow-[0_18px_45px_rgba(0,0,0,0.28)]"
    : "bg-white/70 border-black/10 shadow-[0_18px_40px_rgba(0,0,0,0.08)]";

  const navTextStyle = isDarkBackground
    ? { color: "#ffffff", WebkitTextStroke: "0px rgba(255,255,255,0.35)" }
    : { color: "#111111", WebkitTextStroke: "0px rgba(6, 6, 6, 0.65)" };

  return (
    <>
      {/* Floating Navbar inside Hero */}
      <div
        ref={navbarRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className={`position: fixed absolute top-4 left-1/2 -translate-x-1/2 z-30
        w-[88%] md:w-[56%] lg:w-[62%]
        h-12 px-5 md:px-7
        flex items-center justify-between
        rounded-full
        backdrop-blur-xl
        border
        overflow-hidden transition-all duration-300 ${navbarSurfaceClass}`}
      >
        {/* Hover Light Effect */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: isHovering
              ? `radial-gradient(circle at ${mousePos.x}% ${mousePos.y}%, rgba(255, 255, 255, 0.5) 0%, rgba(237, 234, 234, 0.24) 20%, transparent 40%)`
              : "transparent",
          }}
        />

        {/* Logo */}
        <Link to="/" className="relative z-10">
          <img src={assets.logoMG} alt="MovieGo+" className="w-24 md:w-28" />
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-5 lg:gap-6 relative z-10">
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              style={navTextStyle}
              className={`relative text-[14px] font-medium tracking-[-0.01em]
              transition duration-300
              after:absolute after:-bottom-1 after:left-0 after:h-[2px]
              after:w-0
              after:transition-all after:duration-300
              hover:after:w-full ${navTextClass}`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-3 md:gap-4 text-white relative z-10">
          <Search className="hidden md:block w-5 h-5 cursor-pointer hover:text-primary transition" />

          {!user ? (
            <button
              onClick={openSignIn}
              className="px-4 py-1.5 text-sm rounded-full
              bg-white/18 border border-white/25
              hover:bg-white/28 transition"
            >
              Login
            </button>
          ) : (
            <UserButton>
              <UserButton.MenuItems>
                <UserButton.Action
                  label="My Bookings"
                  labelIcon={<TicketPlus size={15} />}
                  onClick={() => navigate("/my-bookings")}
                />
              </UserButton.MenuItems>
            </UserButton>
          )}

          {/* Mobile Toggle */}
          {isOpen ? (
            <X
              onClick={() => setIsOpen(false)}
              className="md:hidden w-6 h-6 cursor-pointer transition"
            />
          ) : (
            <Menu
              onClick={() => setIsOpen(true)}
              className="md:hidden w-6 h-6 cursor-pointer transition"
            />
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-20
          w-[90%] rounded-2xl
          bg-white/10 backdrop-blur-xl
          border border-white/20
          flex flex-col items-center gap-6 py-8
          text-white text-lg md:hidden">
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              onClick={() => {
                scrollTo(0, 0);
                setIsOpen(false);
              }}
              style={navTextStyle}
              className={
                isDarkBackground
                  ? "text-[13px] text-white hover:text-white transition"
                  : "text-[13px] text-black hover:text-black transition"
              }
            >
              {item.name}
            </Link>
          ))}
        </div>
      )}
    </>
  );
};

export default Navbar;
