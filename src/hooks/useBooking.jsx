import { createContext, useContext, useEffect, useState } from 'react'
import { makeBookingCode } from '../utils/booking'

const BookingContext = createContext(null)
const historyStorageKey = 'gajahberlian-booking-history'
const initialState = {
  date: '',
  courtId: '',
  courtName: '',
  hourlyRate: null,
  serviceFee: null,
  totalAmount: null,
  startHour: null,
  duration: 1,
  customer: { name: '', phone: '', email: '' },
  code: '',
  expiresAt: '',
  paymentCode: '',
  snapToken: '',
  snapRedirectUrl: '',
  paid: false,
  paymentStatus: 'pending',
}

export function BookingProvider({ children }) {
  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(historyStorageKey))
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  const [booking, setBooking] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('badminlap-booking'))
      return { ...initialState, ...saved }
    } catch { return initialState }
  })
  useEffect(() => { localStorage.setItem('badminlap-booking', JSON.stringify(booking)) }, [booking])
  const update = (changes) => setBooking((current) => ({ ...current, ...changes }))
  const completeBooking = (paidAt = new Date().toISOString(), overrides = {}) => {
    const code = overrides.code || booking.code || makeBookingCode()
    const completed = { ...booking, ...overrides, code, paid: true, paymentStatus: 'paid', paidAt }
    const nextHistory = [completed, ...history.filter((item) => item.code !== code)]
    try { localStorage.setItem(historyStorageKey, JSON.stringify(nextHistory)) } catch { /* Keep the in-memory receipt available for this session. */ }
    setHistory(nextHistory)
    setBooking(completed)
    return completed
  }
  const ensureCode = () => {
    if (booking.code) return booking.code
    const code = makeBookingCode(); update({ code }); return code
  }
  const reset = () => setBooking(initialState)
  return <BookingContext.Provider value={{ booking, history, update, ensureCode, completeBooking, reset }}>{children}</BookingContext.Provider>
}

export const useBooking = () => useContext(BookingContext)
