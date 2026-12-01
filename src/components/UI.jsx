import { Link } from "react-router-dom";
import { courts, hourlyRate, serviceFee } from "../data/bookingData";
import { localDate, rupiah, timeLabel, totalPrice } from "../utils/booking";
import { useTranslation } from "../i18n/I18nContext";

export function Button({ to, variant = "primary", children, className = "", ...props }) {
  const base = "inline-flex min-h-12.5 items-center justify-center gap-3 rounded-[11px] px-5.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary: "bg-[#E95D24] text-white shadow-[0_8px_20px_rgba(233,93,36,0.22)] hover:brightness-105 dark:bg-[#FF783D] dark:text-white",
    secondary: "border border-[#DCD5C8] bg-[#FFFCF6]/60 text-[#102B50] hover:border-[#2457C5] hover:bg-[#2457C5]/8 dark:border-[#2B3B54] dark:bg-[#111D32]/70 dark:text-[#F5EFE3] dark:hover:border-[#648DFF]",
    ghost: "bg-transparent px-0 text-[#2457C5] hover:text-[#E95D24] dark:text-[#648DFF] dark:hover:text-[#FF783D]",
    light: "bg-[#FFFCF6] text-[#102B50] hover:bg-white dark:bg-[#111D32] dark:text-[#F5EFE3] dark:hover:bg-[#172640]",
    danger: "border border-[#B63F3A]/30 bg-[#B63F3A]/5 text-[#B63F3A] hover:bg-[#B63F3A]/10 dark:border-[#FF7A6F]/30 dark:text-[#FF9D94] dark:hover:bg-red-950/25",
  };
  const cn = `${base} ${styles[variant]} ${className}`;
  return to ? (
    <Link className={cn} to={to} {...props}>
      {children}
    </Link>
  ) : (
    <button className={cn} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, error, optional, children }) {
  const { t } = useTranslation();
  return (
    <label className="mb-6 flex flex-col gap-2.5 text-[13px] font-semibold text-ink dark:text-cream">
      <span>
        {label} {optional && <em className="font-normal not-italic text-muted dark:text-cream/50">({t("customerPage.optional") || "opsional"})</em>}
      </span>
      {children}
      {error && <small className="font-medium text-danger dark:text-red-400">{error}</small>}
    </label>
  );
}

export function BookingSummary({ booking, compact = false }) {
  const { t } = useTranslation();
  const court = courts.find((item) => item.id === booking.courtId);
  const notSelected = t("bookingPage.notSelected") || "Belum dipilih";
  const rate = booking.hourlyRate ?? hourlyRate;
  const fee = booking.serviceFee ?? serviceFee;
  const computedTotal = booking.totalAmount ?? (rate * Number(booking.duration) + fee);

  const rows = [
    [t("bookingPage.summaryDate") || "Tanggal", localDate(booking.date)],
    [t("bookingPage.summaryCourt") || "Lapangan", booking.courtName || court?.name || notSelected],
    [
      t("bookingPage.summaryTime") || "Jam",
      booking.startHour === null
        ? notSelected
        : `${timeLabel(booking.startHour)}–${timeLabel(booking.startHour + Number(booking.duration))}`,
    ],
    [t("bookingPage.summaryDuration") || "Durasi", `${booking.duration} ${t("pricingPage.hours") || "jam"}`],
    [t("bookingPage.summaryRent") || "Sewa", rupiah(rate * Number(booking.duration))],
    [t("bookingPage.summaryService") || "Biaya layanan", rupiah(fee)],
  ];

  return (
    <aside
      className={`sticky top-24 rounded-[18px] border border-[#DCD5C8] bg-[#FFFCF6] p-5.5 shadow-[0_12px_34px_rgba(16,43,80,0.06)] dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] md:p-7.5 ${
        compact ? "text-sm" : ""
      }`}
      aria-label="Ringkasan booking"
    >
      <p className="mb-4.5 text-[11px] font-bold uppercase tracking-[.16em] text-[#2457C5] dark:text-[#648DFF]">
        {t("bookingPage.summaryTitle") || "Ringkasan pesanan"}
      </p>
      <h2 className="font-display text-3xl text-[#102B50] dark:text-[#F5EFE3]">
        {t("bookingPage.summarySubtitle") || "Waktu bermainmu"}
      </h2>
      <dl className="my-6.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-[#DCD5C8] py-3 text-[13px] dark:border-[#2B3B54]">
            <dt className="text-[#596579] dark:text-[#A9B5C8]">{label}</dt>
            <dd className="m-0 text-right font-semibold text-[#102B50] dark:text-[#F5EFE3]">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex items-end justify-between border-t border-[#DCD5C8] pt-4 dark:border-[#2B3B54]">
        <span className="text-sm font-medium text-[#596579] dark:text-[#A9B5C8]">
          {t("pricingPage.total") || "Total"}
        </span>
        <strong className="font-display text-[27px] text-[#2457C5] dark:text-[#648DFF]">
          {rupiah(computedTotal)}
        </strong>
      </div>
    </aside>
  );
}

export function PageHeading({ eyebrow, title, copy }) {
  const stepMatch = eyebrow?.match(/(\d+)\s*(?:dari|of)\s*(\d+)/i);
  return (
    <header className="mb-10 max-w-3xl md:mb-14">
      {stepMatch && <FlowSteps active={Number(stepMatch[1])} />}
      <p className="mb-4.5 text-[11px] font-bold uppercase tracking-[.16em] text-[#2457C5] dark:text-[#648DFF]">{eyebrow}</p>
      <h1 className="mb-5 font-display text-[40px] font-semibold leading-[1.06] tracking-tight text-[#102B50] dark:text-[#F5EFE3] md:text-6xl">{title}</h1>
      {copy && <p className="max-w-2xl text-base leading-7 text-[#596579] dark:text-[#A9B5C8]">{copy}</p>}
    </header>
  );
}

export function FlowSteps({ active = 1 }) {
  const { lang } = useTranslation();
  const steps = lang === "en" ? ["Schedule", "Customer", "Payment"] : ["Jadwal", "Pemesan", "Pembayaran"];

  return (
    <ol aria-label="Tahapan booking" className="mb-8 flex max-w-xl items-center">
      {steps.map((step, index) => {
        const number = index + 1;
        return (
          <li
            key={step}
            className={`flex flex-1 items-center ${
              number < steps.length ? "after:mx-2 after:h-px after:flex-1 after:bg-[#DCD5C8] dark:after:bg-[#2B3B54] sm:after:mx-4" : ""
            }`}
            aria-current={number === active ? "step" : undefined}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                number === active
                  ? "bg-[#2457C5] text-white dark:bg-[#648DFF] dark:text-[#0B1324]"
                  : number < active
                  ? "bg-[#2457C5]/15 text-[#2457C5] dark:bg-[#648DFF]/20 dark:text-[#648DFF]"
                  : "bg-[#DCD5C8]/60 text-[#596579] dark:bg-[#2B3B54]/60 dark:text-[#A9B5C8]"
              }`}
            >
              {number < active ? "✓" : number}
            </span>
            <span
              className={`ml-2 text-[10px] font-bold uppercase tracking-wide sm:ml-2.5 sm:text-xs ${
                number === active ? "text-[#2457C5] dark:text-[#648DFF]" : "text-[#596579] dark:text-[#A9B5C8]"
              }`}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StateBox({ type = "loading", children }) {
  const theme =
    type === "error"
      ? "justify-start border border-[#B63F3A]/25 bg-[#B63F3A]/8 text-[#B63F3A] dark:border-[#FF7A6F]/30 dark:bg-red-950/30 dark:text-[#FF9D94]"
      : "justify-center border border-[#DCD5C8] bg-[#F5EFE3]/80 text-[#596579] dark:border-[#2B3B54] dark:bg-[#0B1324]/70 dark:text-[#A9B5C8]";

  return (
    <div className={`flex items-center gap-2.5 rounded-[12px] p-4.5 text-center text-[13px] ${theme}`} role={type === "error" ? "alert" : "status"}>
      {type === "loading" && <span className="size-4 animate-spin rounded-full border-2 border-[#DCD5C8] border-t-[#2457C5] dark:border-[#2B3B54] dark:border-t-[#648DFF]" />}
      {children}
    </div>
  );
}
