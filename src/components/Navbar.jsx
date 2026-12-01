import { useEffect, useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Globe, Menu, Moon, Sun, X, User, LogOut, Shield, LogIn } from "lucide-react";
import { NavLink, useLocation, Link, useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import { useTranslation } from "../i18n/I18nContext";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const location = useLocation();
  const isHistoryPage = location.pathname === "/booking/riwayat";
  const navigate = useNavigate();
  const { toggleTheme, isDark } = useTheme();
  const { lang, toggleLang, t } = useTranslation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const items = [
    { to: "/", label: t("nav.home"), end: true },
    { to: "/booking", label: t("nav.booking"), end: true },
    { to: "/tentang", label: t("nav.about") },
    { to: "/daftar-harga", label: t("nav.pricing") },
    { to: "/fasilitas", label: t("nav.facilities") },
    { to: "/lokasi", label: t("nav.location") },
    { to: "/booking/riwayat", label: t("nav.history") },
  ];

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    setOpen(false);
    setUserDropdown(false);
  }, [location.pathname, location.hash]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const glassOnScroll = scrolled && !open;
  const navClass = ({ isActive }) =>
    `border-b-2 py-2 text-[13px] font-semibold transition-colors duration-200 ${
      isActive
        ? "border-[#E95D24] text-[#2457C5] dark:border-[#FF783D] dark:text-[#648DFF]"
        : "border-transparent text-[#596579] hover:text-[#2457C5] dark:text-[#A9B5C8] dark:hover:text-[#648DFF]"
    }`;

  const handleLogout = () => {
    logout();
    setUserDropdown(false);
    navigate("/");
  };

  const firstName = user?.name ? user.name.trim().split(" ")[0] : "";

  return (
    <header
      className={`gb-navbar gb-home-navbar ${isHistoryPage ? "gb-history-navbar" : ""} ${scrolled ? "gb-nav-scrolled" : ""} fixed inset-x-0 top-0 z-50 border-b text-[#102B50] transition-[background-color,border-color,box-shadow,color] duration-200 ease-out dark:text-[#F5EFE3] ${
        glassOnScroll
          ? "border-white/70 bg-[#FFFCF6]/85 shadow-[0_7px_22px_rgba(16,43,80,.09)] backdrop-blur-xl dark:border-[#BFD3F5]/15 dark:bg-[#111D32]/85 dark:shadow-[0_9px_24px_rgba(0,0,0,.22)]"
          : "border-[#DCD5C8]/80 bg-[#FFFCF6]/75 shadow-[0_4px_18px_rgba(16,43,80,.065)] backdrop-blur-lg dark:border-[#2B3B54]/80 dark:bg-[#111D32]/75"
      }`}
    >
      <div className="mx-auto flex h-16 w-[min(1280px,calc(100%-36px))] items-center justify-between md:h-[68px]">
        <NavLink to="/" aria-label="GajahBerlianSportsHall Beranda" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[10px] border border-[#2457C5]/25 bg-[#2457C5]/8 font-display text-lg text-[#2457C5] dark:border-[#648DFF]/30 dark:bg-[#648DFF]/12 dark:text-[#648DFF]">
            B
          </span>
          <span className="font-['Plus_Jakarta_Sans','DM_Sans',sans-serif] text-[15px] font-bold tracking-tight text-[#102B50] dark:text-[#F5EFE3]">
            GajahBerlianSportsHall
          </span>
        </NavLink>

        {/* DESKTOP NAV */}
        <nav className="hidden items-center gap-5 xl:gap-6 min-[1201px]:flex" aria-label="Navigasi utama">
          {items.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={navClass}>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* ACTIONS: THEME, LANG, & AUTH */}
        <div className="hidden items-center gap-2.5 min-[1201px]:flex">
          {/* Admin Portal Shortcut if Admin */}
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-lg border border-[#E95D24]/35 bg-[#E95D24]/10 px-3 py-1.5 text-[11px] font-bold text-[#E95D24] transition-colors hover:bg-[#E95D24]/18 dark:border-[#FF783D]/40 dark:bg-[#FF783D]/12 dark:text-[#FF783D]"
            >
              <Shield size={13} />
              <span>{t("nav.adminPortal")}</span>
            </Link>
          )}

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t("nav.toggleLang")}
            title={t("nav.toggleLang")}
            className="flex items-center gap-1.5 rounded-lg border border-[#DCD5C8] bg-white/40 px-2.5 py-1.5 text-[11px] font-bold text-[#102B50] transition-colors hover:border-[#2457C5]/40 hover:bg-white/70 dark:border-[#2B3B54] dark:bg-white/5 dark:text-[#F5EFE3] dark:hover:border-[#648DFF]/50"
          >
            <Globe size={13} className="text-[#2457C5] dark:text-[#648DFF]" />
            <span className={lang === "id" ? "text-[#E95D24] dark:text-[#FF783D] font-extrabold" : "opacity-55"}>ID</span>
            <span className="opacity-30">/</span>
            <span className={lang === "en" ? "text-[#E95D24] dark:text-[#FF783D] font-extrabold" : "opacity-55"}>EN</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t("nav.lightMode") : t("nav.darkMode")}
            title={isDark ? t("nav.lightMode") : t("nav.darkMode")}
            className="grid size-9 place-items-center rounded-lg border border-[#DCD5C8] bg-white/40 text-[#102B50] transition-colors hover:border-[#2457C5]/40 hover:bg-white/70 dark:border-[#2B3B54] dark:bg-white/5 dark:text-[#F5EFE3] dark:hover:border-[#648DFF]/50"
          >
            {isDark ? (
              <Sun size={16} className="text-[#FF783D] transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon size={16} className="text-[#2457C5] transition-transform duration-300 hover:-rotate-12" />
            )}
          </button>

          {/* USER PROFILE OR AUTH BUTTONS */}
          {isAuthenticated ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdown(!userDropdown)}
                className="flex items-center gap-2 rounded-lg border border-[#2457C5]/30 bg-[#2457C5]/8 px-3 py-1.5 text-xs font-semibold text-[#102B50] transition-colors hover:border-[#2457C5] dark:border-[#648DFF]/35 dark:bg-[#648DFF]/12 dark:text-[#F5EFE3]"
                aria-expanded={userDropdown}
              >
                <span className="grid size-5.5 place-items-center rounded-full bg-[#2457C5] text-[10px] font-black text-white dark:bg-[#648DFF] dark:text-[#0B1324]">
                  {firstName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[100px] truncate">{firstName}</span>
              </button>

              <AnimatePresence>
                {userDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 rounded-[14px] border border-[#DCD5C8] bg-[#FFFCF6]/95 p-2 text-xs text-[#102B50] shadow-2xl backdrop-blur-xl dark:border-[#2B3B54] dark:bg-[#111D32]/95 dark:text-[#F5EFE3]"
                  >
                    <div className="border-b border-[#DCD5C8] px-3 py-2 dark:border-[#2B3B54]">
                      <p className="truncate font-bold">{user?.name}</p>
                      <p className="truncate text-[10px] text-[#596579] dark:text-[#A9B5C8]">{user?.email}</p>
                      <span className="mt-1 inline-block rounded bg-[#2457C5]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#2457C5] dark:bg-[#648DFF]/15 dark:text-[#648DFF]">
                        {user?.role}
                      </span>
                    </div>

                    <Link
                      to="/booking/riwayat"
                      className="flex items-center gap-2 rounded-md px-3 py-2 opacity-85 hover:bg-[#2457C5]/8 hover:opacity-100 dark:hover:bg-[#648DFF]/12"
                      onClick={() => setUserDropdown(false)}
                    >
                      <User size={14} />
                      <span>{t("nav.myBookings")}</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-[#E95D24] hover:bg-[#E95D24]/10 dark:text-[#FF783D]"
                        onClick={() => setUserDropdown(false)}
                      >
                        <Shield size={14} />
                        <span>{t("nav.adminPortal")}</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-md border-t border-[#DCD5C8] px-3 py-2 text-[#B63F3A] hover:bg-red-500/10 dark:border-[#2B3B54] dark:text-[#FF9D94]"
                    >
                      <LogOut size={14} />
                      <span>{t("nav.logout")}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="flex items-center gap-1.5 rounded-lg border border-[#DCD5C8] bg-white/40 px-3 py-1.5 text-xs font-semibold text-[#102B50] transition-colors hover:border-[#2457C5]/50 dark:border-[#2B3B54] dark:bg-white/5 dark:text-[#F5EFE3]"
              >
                <LogIn size={13} />
                <span>{t("nav.login")}</span>
              </Link>
              <Link
                to="/register"
                className="rounded-[9px] bg-[#E95D24] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:brightness-105 dark:bg-[#FF783D]"
              >
                {t("nav.register")}
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <div className="flex items-center gap-2 min-[1201px]:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t("nav.lightMode") : t("nav.darkMode")}
            className="grid size-10 place-items-center rounded-lg border border-[#DCD5C8] bg-white/40 text-[#102B50] dark:border-[#2B3B54] dark:bg-white/5 dark:text-[#F5EFE3]"
          >
            {isDark ? <Sun size={18} className="text-[#FF783D]" /> : <Moon size={18} className="text-[#2457C5]" />}
          </button>

          <button
            type="button"
            aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-lg border border-[#DCD5C8] bg-white/40 text-[#102B50] dark:border-[#2B3B54] dark:bg-white/5 dark:text-[#F5EFE3]"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full max-h-[calc(100vh-80px)] overflow-y-auto border-b border-[#DCD5C8] bg-[#FFFCF6]/95 px-5 py-4 text-[#102B50] shadow-xl backdrop-blur-xl dark:border-[#2B3B54] dark:bg-[#111D32]/95 dark:text-[#F5EFE3] min-[1201px]:hidden"
            aria-label="Navigasi mobile"
          >
            {/* User status card on mobile */}
            {isAuthenticated ? (
              <div className="mb-4 rounded-xl border border-[#DCD5C8] bg-[#F5EFE3]/60 p-3 dark:border-[#2B3B54] dark:bg-[#0B1324]/60">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">{user?.name}</p>
                    <p className="text-[11px] text-[#596579] dark:text-[#A9B5C8]">{user?.email}</p>
                  </div>
                  <span className="rounded bg-[#2457C5]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#2457C5] dark:bg-[#648DFF]/15 dark:text-[#648DFF]">
                    {user?.role}
                  </span>
                </div>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg bg-[#E95D24]/15 py-1.5 text-xs font-bold text-[#E95D24] dark:text-[#FF783D]"
                  >
                    <Shield size={13} />
                    <span>{t("nav.adminPortal")}</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="mb-4 grid grid-cols-2 gap-2 border-b border-[#DCD5C8] pb-4 dark:border-[#2B3B54]">
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#DCD5C8] py-2.5 text-xs font-bold dark:border-[#2B3B54]"
                >
                  <LogIn size={14} />
                  <span>{t("nav.login")}</span>
                </Link>
                <Link
                  to="/register"
                  className="flex items-center justify-center rounded-lg bg-[#E95D24] py-2.5 text-xs font-bold text-white dark:bg-[#FF783D]"
                >
                  <span>{t("nav.register")}</span>
                </Link>
              </div>
            )}

            {items.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center justify-between border-b border-[#DCD5C8]/60 py-3.5 text-xs font-bold uppercase tracking-[.12em] last:border-0 dark:border-[#2B3B54]/60 ${
                    isActive ? "text-[#2457C5] dark:text-[#648DFF]" : "opacity-75"
                  }`
                }
              >
                <span>{label}</span>
                <ArrowUpRight size={14} />
              </NavLink>
            ))}

            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-between py-3 text-xs font-bold uppercase tracking-[.12em] text-[#B63F3A] dark:text-[#FF9D94]"
              >
                <span>{t("nav.logout")}</span>
                <LogOut size={14} />
              </button>
            )}

            {/* Mobile Language Switcher Row */}
            <div className="mt-3 flex items-center justify-between border-t border-[#DCD5C8] pt-4 pb-2 dark:border-[#2B3B54]">
              <span className="text-xs uppercase tracking-wider text-[#596579] dark:text-[#A9B5C8]">
                {t("nav.toggleLang")}
              </span>
              <button
                type="button"
                onClick={toggleLang}
                className="flex items-center gap-1.5 rounded-lg border border-[#DCD5C8] bg-white/40 px-3 py-1.5 text-xs font-bold dark:border-[#2B3B54] dark:bg-white/5"
              >
                <Globe size={14} className="text-[#2457C5] dark:text-[#648DFF]" />
                <span className={lang === "id" ? "text-[#E95D24] dark:text-[#FF783D] font-extrabold" : "opacity-55"}>ID</span>
                <span className="opacity-30">/</span>
                <span className={lang === "en" ? "text-[#E95D24] dark:text-[#FF783D] font-extrabold" : "opacity-55"}>EN</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
