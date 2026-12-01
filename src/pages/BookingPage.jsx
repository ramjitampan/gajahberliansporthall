import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookingSummary, Button, Field, PageHeading, StateBox } from "../components/UI";
import { courts as fallbackCourts, durations, hours as fallbackHours } from "../data/bookingData";
import { useBooking } from "../hooks/useBooking";
import { isSlotAvailable, timeLabel, today } from "../utils/booking";
import { useTranslation } from "../i18n/I18nContext";
import { apiClient } from "../services/apiClient";

const isDemoMode = import.meta.env.MODE === "demo";
const control = "w-full rounded-[10px] border border-[#DCD5C8] bg-[#FFFCF6] px-3.5 py-3 text-[#102B50] dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] focus:outline-none focus:ring-2 focus:ring-[#2457C5] dark:focus:ring-[#648DFF]";
const card = "rounded-[18px] border border-[#DCD5C8] bg-[#FFFCF6] p-5.5 md:p-8.5 dark:border-[#2B3B54] dark:bg-[#111D32] dark:text-[#F5EFE3] shadow-[0_12px_34px_rgba(16,43,80,0.06)]";

export default function BookingPage() {
  const { t } = useTranslation();
  const { booking, update } = useBooking();
  const navigate = useNavigate();
  const [courtsList, setCourtsList] = useState(isDemoMode ? fallbackCourts : []);
  const [slots, setSlots] = useState([]);
  const [loadingCourts, setLoadingCourts] = useState(!isDemoMode);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");

  // Default date to today if empty
  useEffect(() => {
    if (!booking.date) {
      update({ date: today() });
    }
  }, []);

  // Load courts from backend
  useEffect(() => {
    if (isDemoMode) {
      if (!booking.courtId && fallbackCourts[0]) {
        update({ courtId: fallbackCourts[0].id, courtName: fallbackCourts[0].name });
      }
      return;
    }

    let mounted = true;
    setLoadingCourts(true);
    apiClient
      .getCourts()
      .then((data) => {
        if (!mounted) return;
        const active = Array.isArray(data) ? data.filter((c) => c.isActive !== false) : [];
        const list = active.length > 0 ? active : fallbackCourts;
        setCourtsList(list);
        const matched = list.find((c) => c.id === booking.courtId) || list[0];
        if (matched) {
          update({
            courtId: matched.id,
            courtName: matched.name,
            hourlyRate: matched.baseHourlyRate ?? null,
          });
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message || "Gagal memuat daftar lapangan.");
        setCourtsList(fallbackCourts);
      })
      .finally(() => {
        if (mounted) setLoadingCourts(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Load availability when courtId, date, or duration changes
  useEffect(() => {
    if (!booking.courtId || !booking.date) return;

    if (isDemoMode) {
      setSlots(
        fallbackHours.map((hour) => ({
          startHour: hour,
          isAvailable: isSlotAvailable(booking.courtId, hour, booking.duration),
          reason: null,
        }))
      );
      return;
    }

    let mounted = true;
    setLoadingSlots(true);
    setError("");
    apiClient
      .getAvailability(booking.courtId, booking.date, booking.duration)
      .then((res) => {
        if (!mounted) return;
        setSlots(Array.isArray(res?.slots) ? res.slots : []);
        if (res?.hourlyRate || res?.courtName) {
          update({
            courtName: res.courtName || booking.courtName,
            hourlyRate: res.hourlyRate ?? booking.hourlyRate,
          });
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setSlots([]);
        setError(err.message || "Gagal memuat ketersediaan jadwal.");
      })
      .finally(() => {
        if (mounted) setLoadingSlots(false);
      });

    return () => {
      mounted = false;
    };
  }, [booking.courtId, booking.date, booking.duration]);

  const loading = loadingCourts || loadingSlots;

  const availableCount = useMemo(
    () => slots.filter((slot) => slot.isAvailable).length,
    [slots],
  );

  const selectedSlot = useMemo(
    () => slots.find((slot) => slot.startHour === booking.startHour),
    [slots, booking.startHour],
  );

  const canContinue = Boolean(
    booking.date && booking.courtId && booking.startHour !== null && selectedSlot?.isAvailable,
  );

  const proceed = () => {
    if (!canContinue) return setError(t("bookingPage.validationSelect"));
    navigate("/booking/data-pemesan");
  };

  return (
    <div className="mx-auto w-[calc(100%-32px)] py-14 md:w-[min(1180px,calc(100%-48px))] md:py-20">
      <PageHeading
        eyebrow={t("bookingPage.stepLabel")}
        title={t("bookingPage.title")}
        copy={t("bookingPage.copy")}
      />

      <div className="grid items-start gap-7 lg:grid-cols-[1.4fr_.65fr]">
        <section className={card}>
          <div className="grid gap-4.5 sm:grid-cols-2">
            <Field label={t("bookingPage.dateLabel")}>
              <input
                className={control}
                type="date"
                min={today()}
                value={booking.date}
                onChange={(event) => update({ date: event.target.value, startHour: null })}
              />
            </Field>

            <Field label={t("bookingPage.durationLabel")}>
              <select
                className={control}
                value={booking.duration}
                onChange={(event) => update({ duration: Number(event.target.value), startHour: null })}
              >
                {durations.map((duration) => (
                  <option key={duration} value={duration} className="bg-[#FFFCF6] text-[#102B50] dark:bg-[#111D32] dark:text-[#F5EFE3]">
                    {duration} {t("bookingPage.hoursUnit")}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <fieldset className="mb-7.5">
            <legend className="mb-3.5 text-[13px] font-bold text-ink dark:text-cream">
              {t("bookingPage.courtSelect")}
            </legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {courtsList.map((court) => (
                <button
                  key={court.id}
                  type="button"
                  aria-pressed={booking.courtId === court.id}
                  className={`rounded-[12px] p-3.5 text-left transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-[#E95D24] ${
                    booking.courtId === court.id
                      ? "border-2 border-[#2457C5] bg-[#2457C5]/8 dark:border-[#648DFF] dark:bg-[#648DFF]/12"
                      : "border border-[#DCD5C8] bg-[#FFFCF6] hover:border-[#2457C5] dark:border-[#2B3B54] dark:bg-[#0B1324]/60 dark:hover:border-[#648DFF]"
                  }`}
                  onClick={() =>
                    update({
                      courtId: court.id,
                      courtName: court.name,
                      hourlyRate: court.baseHourlyRate ?? booking.hourlyRate,
                      startHour: null,
                    })
                  }
                >
                  <span className="block text-[13px] font-bold text-[#102B50] dark:text-[#F5EFE3]">{court.name}</span>
                  <small className="mt-1 block text-[10px] text-[#596579] dark:text-[#A9B5C8]">
                    {court.note || court.surfaceType || `Lapangan ${court.courtNumber ?? ""}`}
                  </small>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3.5 w-full text-[13px] font-bold text-[#102B50] dark:text-[#F5EFE3]">
              {t("bookingPage.startHour")}{" "}
              <span className="mt-2 block text-[11px] font-normal text-[#596579] dark:text-[#A9B5C8] sm:float-right sm:mt-0">
                <i className="mr-1.5 inline-block size-1.5 rounded-full bg-[#2457C5] dark:bg-[#648DFF]" />{" "}
                {t("bookingPage.statusAvailable")}{" "}
                <i className="mr-1.5 ml-3 inline-block size-1.5 rounded-full bg-[#bbb9b1] dark:bg-white/30" />{" "}
                {t("bookingPage.statusBooked")}
              </span>
            </legend>

            {loading ? (
              <StateBox>{t("bookingPage.checking")}</StateBox>
            ) : availableCount === 0 ? (
              <StateBox type="empty">{t("bookingPage.noSlots")}</StateBox>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {slots.map((slot) => {
                  const hour = slot.startHour;
                  const available = slot.isAvailable;
                  const selected = booking.startHour === hour;
                  return (
                    <button
                      type="button"
                      key={hour}
                      disabled={!available}
                      aria-pressed={selected}
                      className={`rounded-[10px] p-3.5 text-left transition focus-visible:outline-3 focus-visible:outline-[#E95D24] ${
                        !available
                          ? "border border-[#DCD5C8]/70 bg-[#EBE5D8]/60 text-[#8e8a82] line-through dark:border-[#2B3B54]/50 dark:bg-[#0B1324]/40 dark:text-white/30"
                          : selected
                          ? "border-2 border-[#2457C5] bg-[#2457C5]/10 dark:border-[#648DFF] dark:bg-[#648DFF]/15 dark:text-[#F5EFE3]"
                          : "border border-[#DCD5C8] bg-[#FFFCF6] hover:border-[#2457C5] dark:border-[#2B3B54] dark:bg-[#0B1324]/60 dark:text-[#F5EFE3] dark:hover:border-[#648DFF]"
                      }`}
                      onClick={() => {
                        update({ startHour: hour });
                        setError("");
                      }}
                    >
                      <b className="block">{timeLabel(hour)}</b>
                      <span className="mt-1 block text-[10px]">
                        {!available
                          ? slot.reason === "MAINTENANCE"
                            ? "Maintenance"
                            : t("bookingPage.badgeBooked")
                          : selected
                          ? t("bookingPage.badgeSelected")
                          : t("bookingPage.badgeAvailable")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          {error && (
            <div className="mt-5">
              <StateBox type="error">{error}</StateBox>
            </div>
          )}

          <div className="mt-7.5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button to="/" variant="ghost">
              {t("bookingPage.backHome")}
            </Button>
            <Button disabled={loading || !canContinue} onClick={proceed}>
              {t("bookingPage.nextCustomer")}
            </Button>
          </div>
        </section>

        <BookingSummary booking={booking} />
      </div>
    </div>
  );
}
