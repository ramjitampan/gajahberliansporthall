import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookingSummary, Button, PageHeading, StateBox } from "../components/UI";
import { useBooking } from "../hooks/useBooking";
import { paymentService } from "../services/paymentService";
import { apiClient } from "../services/apiClient";
import { rupiah, totalPrice } from "../utils/booking";
import { useTranslation } from "../i18n/I18nContext";

const isDemoMode = import.meta.env.MODE === "demo";
const inFlightPaymentSessions = new Map();

function getOrCreatePaymentSession(bookingCode) {
  if (!inFlightPaymentSessions.has(bookingCode)) {
    const promise = apiClient.createPaymentSession(bookingCode).finally(() => {
      inFlightPaymentSessions.delete(bookingCode);
    });
    inFlightPaymentSessions.set(bookingCode, promise);
  }
  return inFlightPaymentSessions.get(bookingCode);
}
const SNAP_SCRIPT_URL =
  import.meta.env.VITE_MIDTRANS_SNAP_URL || "https://app.sandbox.midtrans.com/snap/snap.js";
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "";

function loadSnapScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.snap) return Promise.resolve(true);
  if (!MIDTRANS_CLIENT_KEY) return Promise.resolve(false);

  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${SNAP_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.snap)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = SNAP_SCRIPT_URL;
    script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentPage() {
  const { t } = useTranslation();
  const { booking, update, ensureCode, completeBooking } = useBooking();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(!isDemoMode);
  const [error, setError] = useState("");
  const [snapReady, setSnapReady] = useState(false);

  useEffect(() => {
    if (isDemoMode) {
      if (booking.customer?.name) ensureCode();
      return;
    }

    if (!booking.code) {
      setInitializing(false);
      return;
    }

    let mounted = true;
    setInitializing(true);
    setError("");

    Promise.all([
      booking.snapToken && booking.paymentCode
        ? Promise.resolve({
            paymentCode: booking.paymentCode,
            grossAmount: booking.totalAmount,
            snapToken: booking.snapToken,
            snapRedirectUrl: booking.snapRedirectUrl,
          })
        : getOrCreatePaymentSession(booking.code),
      loadSnapScript(),
    ])
      .then(([session, isSnapLoaded]) => {
        if (!mounted) return;
        setSnapReady(isSnapLoaded);
        if (session) {
          update({
            paymentCode: session.paymentCode,
            snapToken: session.snapToken,
            snapRedirectUrl: session.snapRedirectUrl,
            totalAmount: session.grossAmount ?? booking.totalAmount,
          });
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message || "Gagal menyiapkan sesi pembayaran Midtrans.");
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });

    return () => {
      mounted = false;
    };
  }, [booking.code]);

  if (!booking.customer?.name || !booking.date || booking.startHour === null) {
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

  const verifyServerPayment = async (paymentCode = booking.paymentCode, { silent = false } = {}) => {
    if (!paymentCode) return false;
    const res = await apiClient.getPaymentStatus(paymentCode);
    const normalized = String(res?.status || "").toUpperCase();
    if (normalized === "PAID" || normalized === "SETTLEMENT" || normalized === "CAPTURE") {
      completeBooking(res?.paidAt || new Date().toISOString());
      navigate("/booking/konfirmasi");
      return true;
    }
    if (normalized === "EXPIRE" || normalized === "EXPIRED") {
      update({ paid: false, paymentStatus: "expired" });
      if (!silent) setError(t("paymentPage.errExpired"));
      return false;
    }
    if (normalized === "CANCEL" || normalized === "CANCELLED" || normalized === "DENY" || normalized === "FAILED") {
      update({ paid: false, paymentStatus: "failed" });
      if (!silent) setError(t("paymentPage.errFailed"));
      return false;
    }
    update({ paymentStatus: "pending", paid: false });
    if (!silent) setError(t("paymentPage.errPendingCheck"));
    return false;
  };

  // Poll Midtrans status automatically while waiting for sandbox/webhook confirmation
  useEffect(() => {
    if (isDemoMode || !booking.paymentCode || booking.paid) return;

    let cancelled = false;
    const poll = () => {
      if (cancelled) return;
      verifyServerPayment(booking.paymentCode, { silent: true }).catch(() => {});
    };

    const intervalId = setInterval(poll, 4000);
    window.addEventListener("focus", poll);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener("focus", poll);
    };
  }, [booking.paymentCode, booking.paid]);

  const payWithMidtrans = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (snapReady && window.snap && booking.snapToken) {
        window.snap.pay(booking.snapToken, {
          onSuccess: async () => {
            await verifyServerPayment();
            setBusy(false);
          },
          onPending: () => {
            setError(t("paymentPage.errPendingCheck"));
            setBusy(false);
          },
          onError: () => {
            setError(t("paymentPage.errFailed"));
            setBusy(false);
          },
          onClose: () => {
            setBusy(false);
          },
        });
        return;
      }

      if (booking.snapRedirectUrl) {
        window.open(booking.snapRedirectUrl, "_blank", "noopener,noreferrer");
      } else {
        setError("URL pembayaran Midtrans belum tersedia. Silakan muat ulang halaman.");
      }
      setBusy(false);
    } catch (err) {
      setError(err.message || "Gagal membuka halaman pembayaran.");
      setBusy(false);
    }
  };

  const simulate = async (status) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await paymentService.simulate(status);
      if (status === "success") {
        completeBooking(result?.paidAt);
        navigate("/booking/konfirmasi");
      } else {
        update({ paid: false, paymentStatus: status });
        setError(status === "expired" ? t("paymentPage.errExpired") : t("paymentPage.errFailed"));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (isDemoMode) {
        const result = await paymentService.checkStatus();
        update({ paymentStatus: result.status, paid: false });
        setError(t("paymentPage.errPendingCheck"));
      } else {
        await verifyServerPayment();
      }
    } catch (err) {
      setError(err.message || t("paymentPage.errPendingCheck"));
    } finally {
      setBusy(false);
    }
  };

  const displayAmount = booking.totalAmount ?? totalPrice(booking.duration);

  return (
    <div className="mx-auto w-[calc(100%-32px)] py-14 md:w-[min(1180px,calc(100%-48px))] md:py-20">
      <PageHeading
        eyebrow={t("paymentPage.stepLabel")}
        title={t("paymentPage.title")}
        copy={t("paymentPage.copy")}
      />

      <div className="grid items-start gap-7 lg:grid-cols-[1.4fr_.65fr]">
        <section className="flex flex-col items-center rounded-[18px] border border-[#DCD5C8] bg-[#FFFCF6] p-5.5 shadow-[0_12px_34px_rgba(16,43,80,0.06)] dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] md:p-8.5">
          <div className="self-start rounded-full bg-[#fff4d8] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-[#95600A] dark:bg-[#342711] dark:text-[#F3C46D]">
            <i className="mr-1.5 inline-block size-1.5 rounded-full bg-[#E95D24] dark:bg-[#FF783D]" />
            {booking.paymentStatus === "expired"
              ? t("paymentPage.statusExpired")
              : booking.paymentStatus === "failed"
              ? t("paymentPage.statusFailed")
              : t("paymentPage.statusPending")}
          </div>

          <div className="my-6 flex w-full justify-between text-xs text-[#596579] dark:text-[#A9B5C8]">
            <span>{t("paymentPage.bookingCode")}</span>
            <strong className="tracking-[.08em] text-[#102B50] dark:text-[#F5EFE3]">{booking.code}</strong>
          </div>

          <div className="mb-7 w-full border-y border-[#DCD5C8] py-5 text-center dark:border-[#2B3B54]">
            <span className="text-[10px] font-bold uppercase tracking-[.16em] text-[#596579] dark:text-[#A9B5C8]">
              {t("paymentPage.totalPayment")}
            </span>
            <strong className="mt-2 block font-display text-4xl text-[#2457C5] dark:text-[#648DFF]">
              {rupiah(displayAmount)}
            </strong>
            {booking.expiresAt && !isDemoMode && (
              <p className="mt-2 text-[11px] text-[#596579] dark:text-[#A9B5C8]">
                Batas pembayaran: {new Date(booking.expiresAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
              </p>
            )}
          </div>

          {isDemoMode ? (
            <>
              {/* QRIS demo box stays high-contrast white card for real QR aesthetic */}
              <div className="w-70 max-w-full rounded-[14px] border border-[#DCD5C8] bg-white p-4.5 text-center text-[#102B50] shadow-xl dark:border-[#2B3B54]">
                <div className="mb-3 flex items-center justify-between">
                  <b className="text-xl italic text-[#102B50]">QRIS</b>
                  <span className="rounded bg-[#102B50] px-1.5 py-0.5 text-[9px] text-white">DEMO</span>
                </div>
                <div className="grid aspect-square grid-cols-9 gap-0.5 border-2 border-[#102B50] bg-white p-1">
                  {Array.from({ length: 81 }, (_, i) => (
                    <i
                      key={i}
                      className={
                        (i * 7 + i * i) % 5 < 2 ||
                        [0, 1, 2, 9, 10, 11, 18, 19, 20, 6, 7, 8, 15, 16, 17, 24, 25, 26].includes(i)
                          ? "bg-[#102B50]"
                          : "bg-white"
                      }
                    />
                  ))}
                </div>
                <b className="mt-3 block text-[#102B50]">GajahBerlianSportsHall</b>
                <small className="text-[#596579]">{t("paymentPage.qrisNote")}</small>
              </div>

              <ol className="my-7 list-decimal self-stretch pl-7 text-[13px] leading-7 text-[#596579] dark:text-[#A9B5C8]">
                <li>{t("paymentPage.step1")}</li>
                <li>{t("paymentPage.step2")}</li>
                <li>{t("paymentPage.step3")}</li>
              </ol>
            </>
          ) : (
            <div className="my-4 w-full rounded-[14px] border border-[#DCD5C8] bg-[#F5EFE3]/60 p-5 text-center dark:border-[#2B3B54] dark:bg-[#0B1324]/50">
              <p className="text-sm font-semibold text-[#102B50] dark:text-[#F5EFE3]">
                {initializing ? "Menyiapkan sesi pembayaran Midtrans..." : "Pembayaran Aman via Midtrans Snap"}
              </p>
              <p className="mt-1.5 text-xs text-[#596579] dark:text-[#A9B5C8]">
                Mendukung QRIS, Virtual Account, GoPay, ShopeePay, dan transfer bank.
              </p>
              {booking.paymentCode && (
                <p className="mt-2 text-[11px] font-mono text-[#2457C5] dark:text-[#648DFF]">
                  Ref: {booking.paymentCode}
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="mb-4 w-full">
              <StateBox type="error">{error}</StateBox>
            </div>
          )}

          <div className="mt-3 grid w-full gap-2.5">
            {!isDemoMode && (
              <Button disabled={busy || initializing || (!booking.snapToken && !booking.snapRedirectUrl)} onClick={payWithMidtrans}>
                {busy || initializing ? t("customerPage.preparing") : "Bayar Sekarang (Midtrans)"}
              </Button>
            )}
            <Button disabled={busy || initializing} variant="secondary" onClick={checkStatus}>
              {t("paymentPage.btnCheckStatus")}
            </Button>
            {isDemoMode && (
              <>
                <Button disabled={busy} onClick={() => simulate("success")}>
                  {busy ? t("customerPage.preparing") : t("paymentPage.btnSimulateSuccess")}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button disabled={busy} variant="danger" onClick={() => simulate("failed")}>
                    {t("paymentPage.btnSimulateFailed")}
                  </Button>
                  <Button disabled={busy} variant="secondary" onClick={() => simulate("expired")}>
                    {t("paymentPage.btnSimulateExpired")}
                  </Button>
                </div>
              </>
            )}
            <Button to="/booking/data-pemesan" variant="ghost">
              {t("paymentPage.back")}
            </Button>
          </div>
        </section>

        <BookingSummary booking={booking} />
      </div>
    </div>
  );
}
