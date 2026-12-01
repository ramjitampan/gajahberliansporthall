import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { CheckCircle2, User } from "lucide-react";
import { BookingSummary, Button, Field, PageHeading, StateBox } from "../components/UI";
import { useBooking } from "../hooks/useBooking";
import { useTranslation } from "../i18n/I18nContext";
import { useAuth } from "../context/AuthContext";
import { apiClient } from "../services/apiClient";

const isDemoMode = import.meta.env.MODE === "demo";
const control = "w-full rounded-[10px] border border-[#DCD5C8] bg-[#FFFCF6] px-3.5 py-3 text-[#102B50] dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] focus:outline-none focus:ring-2 focus:ring-[#2457C5] dark:focus:ring-[#648DFF]";
const card = "rounded-[18px] border border-[#DCD5C8] bg-[#FFFCF6] p-5.5 md:p-8.5 dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] shadow-[0_12px_34px_rgba(16,43,80,0.06)]";

export default function CustomerPage() {
  const { t } = useTranslation();
  const { booking, update, ensureCode } = useBooking();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(() => ({
    name: booking.customer?.name || user?.name || "",
    phone: booking.customer?.phone || user?.phone || "",
    email: booking.customer?.email || user?.email || "",
  }));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [busy, setBusy] = useState(false);

  // If user state loads or changes, prefill empty fields
  useEffect(() => {
    if (user) {
      setForm((prev) => {
        const next = {
          name: prev.name || user.name || "",
          phone: prev.phone || user.phone || "",
          email: prev.email || user.email || "",
        };
        update({ customer: next });
        return next;
      });
    }
  }, [user]);

  const change = (e) => {
    const next = { ...form, [e.target.name]: e.target.value };
    setForm(next);
    update({ customer: next });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (form.name.trim().length < 3) next.name = t("customerPage.errName");
    if (!/^(?:\+62|62|0)8[1-9][0-9]{6,11}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      next.phone = t("customerPage.errPhone");
    }
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
      next.email = t("customerPage.errEmail");
    }
    setErrors(next);
    setApiError("");
    if (Object.keys(next).length) return;
    setBusy(true);

    if (isDemoMode) {
      ensureCode();
      setTimeout(() => navigate("/booking/pembayaran"), 350);
      return;
    }

    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const notes = `${form.name.trim()} | ${form.phone.trim()}${form.email.trim() ? ` | ${form.email.trim()}` : ""}`;

      const created = await apiClient.createBooking({
        courtId: booking.courtId,
        date: booking.date,
        startHour: Number(booking.startHour),
        duration: Number(booking.duration),
        notes,
        idempotencyKey,
      });

      update({
        code: created.bookingCode,
        courtName: created.courtName || booking.courtName,
        hourlyRate: created.hourlyRate ?? booking.hourlyRate,
        serviceFee: created.serviceFee ?? booking.serviceFee,
        totalAmount: created.totalAmount ?? booking.totalAmount,
        expiresAt: created.expiresAt || "",
        paymentCode: "",
        snapToken: "",
        snapRedirectUrl: "",
        paid: false,
        paymentStatus: "pending",
      });

      navigate("/booking/pembayaran");
    } catch (err) {
      setApiError(err.message || "Gagal membuat reservasi. Silakan coba lagi.");
      setBusy(false);
    }
  };

  if (!booking.date || booking.startHour === null) {
    return (
      <div className="mx-auto w-[min(700px,calc(100%-48px))] py-[15vh] text-center">
        <PageHeading
          eyebrow={t("customerPage.incompleteEyebrow")}
          title={t("customerPage.incompleteTitle")}
        />
        <Button to="/booking">{t("customerPage.incompleteButton")}</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-[calc(100%-32px)] py-14 md:w-[min(1180px,calc(100%-48px))] md:py-20">
      <PageHeading
        eyebrow={t("customerPage.stepLabel")}
        title={t("customerPage.title")}
        copy={t("customerPage.copy")}
      />

      <div className="grid items-start gap-7 lg:grid-cols-[1.4fr_.65fr]">
        <form className={card} onSubmit={submit} noValidate>
          {isAuthenticated ? (
            <div className="mb-6 flex items-center gap-3 rounded-[10px] border-l-3 border-[#2457C5] bg-[#2457C5]/8 p-3.5 text-xs text-[#102B50] dark:border-[#648DFF] dark:bg-[#648DFF]/12 dark:text-[#F5EFE3]">
              <CheckCircle2 size={17} className="shrink-0 text-[#2457C5] dark:text-[#648DFF]" />
              <div>
                <p className="font-semibold">Masuk sebagai {user?.name}</p>
                <p className="text-[#596579] dark:text-[#A9B5C8]">Data pemesan otomatis diselaraskan dengan akun Anda ({user?.email}).</p>
              </div>
            </div>
          ) : (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#DCD5C8] bg-[#F5EFE3]/50 p-3.5 text-xs dark:border-[#2B3B54] dark:bg-[#0B1324]/50">
              <div className="flex items-center gap-2.5 text-[#596579] dark:text-[#A9B5C8]">
                <User size={15} className="shrink-0 text-[#2457C5] dark:text-[#648DFF]" />
                <span>Pesan sebagai Tamu. Ingin menyimpan riwayat booking di semua perangkat?</span>
              </div>
              <Link
                to="/login?redirect=/booking/data-pemesan"
                className="font-bold text-[#2457C5] underline underline-offset-4 hover:text-[#E95D24] dark:text-[#648DFF] dark:hover:text-[#FF783D]"
              >
                Masuk ke Akun
              </Link>
            </div>
          )}

          <Field label={t("customerPage.nameLabel")} error={errors.name}>
            <input
              className={control}
              autoFocus={!isAuthenticated}
              autoComplete="name"
              name="name"
              value={form.name}
              onChange={change}
              placeholder={t("customerPage.namePlaceholder")}
            />
          </Field>

          <Field label={t("customerPage.phoneLabel")} error={errors.phone}>
            <input
              className={control}
              inputMode="tel"
              autoComplete="tel"
              name="phone"
              value={form.phone}
              onChange={change}
              placeholder={t("customerPage.phonePlaceholder")}
            />
          </Field>

          <Field label={t("customerPage.emailLabel")} optional error={errors.email}>
            <input
              className={control}
              type="email"
              name="email"
              value={form.email}
              onChange={change}
              placeholder={t("customerPage.emailPlaceholder")}
            />
          </Field>

          <p className="border-l-2 border-[#E95D24] pl-3.5 text-xs leading-6 text-[#596579] dark:border-[#FF783D] dark:text-[#A9B5C8]">
            {t("customerPage.storageNote")}
          </p>

          {apiError && (
            <div className="mb-5">
              <StateBox type="error">{apiError}</StateBox>
            </div>
          )}

          <div className="mt-7.5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button to="/booking" variant="ghost">
              {t("customerPage.back")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("customerPage.preparing") : t("customerPage.nextPayment")}
            </Button>
          </div>
        </form>

        <BookingSummary booking={booking} />
      </div>
    </div>
  );
}
