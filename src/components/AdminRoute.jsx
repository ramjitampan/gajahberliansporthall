import { Navigate, Outlet, useLocation, Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../i18n/I18nContext";

export default function AdminRoute() {
  const { user, isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0B1324] text-[#F5EFE3]">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="size-10 animate-spin rounded-full border-2 border-[#648DFF]/20 border-t-[#648DFF]" />
          <p className="text-xs uppercase tracking-widest text-[#648DFF]/80">Memverifikasi Sesi...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F5EFE3] px-4 py-12 text-[#102B50] dark:bg-[#0B1324] dark:text-[#F5EFE3]">
        <div className="mx-auto max-w-md rounded-[18px] border border-[#DCD5C8] bg-[#FFFCF6] p-8 text-center shadow-lg dark:border-[#2B3B54] dark:bg-[#111D32]">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-danger/10 text-danger dark:bg-red-400/10 dark:text-red-300">
            <ShieldAlert size={24} />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-danger dark:text-red-300">
            403 - Akses Ditolak
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Halaman Khusus Administrator</h1>
          <p className="mt-3 text-sm leading-6 text-[#596579] dark:text-[#A9B5C8]">
            Akun Anda ({user?.email}) terdaftar sebagai pelanggan dan tidak memiliki izin untuk mengakses area manajemen venue.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[#DCD5C8] bg-[#FFFCF6] px-4 text-xs font-bold text-[#102B50] transition hover:border-[#2457C5] dark:border-[#2B3B54] dark:bg-[#0B1324] dark:text-[#F5EFE3] dark:hover:border-[#648DFF]"
            >
              <ArrowLeft size={14} /> Kembali ke Beranda
            </Link>
            <Link
              to="/booking"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[#E95D24] px-4 text-xs font-bold text-white transition hover:brightness-105 dark:bg-[#FF783D]"
            >
              Pesan Lapangan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
