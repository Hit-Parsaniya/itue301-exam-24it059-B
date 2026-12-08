import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Stethoscope,
  Video,
} from 'lucide-react'
import api from '../services/api'

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
]
const MIN_BOOKING_DATE = new Date().toISOString().slice(0, 10)

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([])
  const [form, setForm] = useState({
    doctorId: '',
    date: '',
    timeSlot: '',
    visitType: 'in-person',
  })
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadDoctors() {
      try {
        const response = await api.get('/doctors', { signal: controller.signal })
        const doctorList = response.data?.data?.doctors

        if (!Array.isArray(doctorList)) {
          throw new Error('The server returned an invalid doctor list.')
        }

        setDoctors(doctorList)
      } catch (loadError) {
        if (loadError.code !== 'ERR_CANCELED') {
          setError(
            loadError.userMessage ||
              loadError.message ||
              'Unable to load doctors. Please try again.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingDoctors(false)
        }
      }
    }

    loadDoctors()
    return () => controller.abort()
  }, [])

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor.id === form.doctorId) ?? null,
    [doctors, form.doctorId],
  )

  const payableFee = selectedDoctor
    ? form.visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null

  function updateForm(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }))
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedDoctor || !selectedDoctor.isAvailable) {
      setError('Choose an available doctor to continue.')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await api.post('/appointments', {
        doctorId: form.doctorId,
        date: form.date,
        timeSlot: form.timeSlot,
        visitType: form.visitType,
      })
      const appointmentNo = response.data?.data?.appointment?.appointmentNo

      if (!appointmentNo) {
        throw new Error('The appointment was saved but no appointment number was returned.')
      }

      setSuccess(`Appointment ${appointmentNo} booked successfully.`)
      setForm({
        doctorId: '',
        date: '',
        timeSlot: '',
        visitType: 'in-person',
      })
    } catch (submitError) {
      setError(
        submitError.userMessage ||
          submitError.message ||
          'Unable to book this appointment. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="booking-page">
      <header className="booking-heading">
        <span className="booking-eyebrow">YOUR CARE, ON YOUR SCHEDULE</span>
        <h1>Book an appointment</h1>
        <p>Choose a doctor and a time that works for you.</p>
      </header>

      <div className="booking-layout">
        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="booking-form-heading">
            <span className="booking-step">01</span>
            <div>
              <h2>Appointment details</h2>
              <p>All fields are required to reserve your visit.</p>
            </div>
          </div>

          {!isLoadingDoctors && !error && doctors.length === 0 && (
            <p className="booking-notice" role="status">
              No doctors are currently listed. Please check back soon.
            </p>
          )}

          {error && (
            <p className="booking-message booking-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="booking-message booking-success" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{success}</span>
            </p>
          )}

          <div className="booking-fields">
            <div className="booking-field booking-field-wide">
              <label htmlFor="doctorId">
                <Stethoscope size={16} aria-hidden="true" />
                Doctor
              </label>
              <select
                id="doctorId"
                onChange={(event) => updateForm('doctorId', event.target.value)}
                required
                value={form.doctorId}
              >
                <option value="">Select a doctor</option>
                {doctors.map((doctor) => (
                  <option
                    disabled={!doctor.isAvailable}
                    key={doctor.id}
                    value={doctor.id}
                  >
                    {doctor.name} · {doctor.specialization} · ₹
                    {doctor.consultationFee} ·{' '}
                    {doctor.isAvailable ? 'Available' : 'Unavailable'}
                  </option>
                ))}
              </select>

              {isLoadingDoctors && (
                <div
                  aria-label="Loading available doctors"
                  className="doctor-options-skeleton"
                  role="status"
                >
                  <span className="sr-only">Loading available doctors…</span>
                  {[0, 1, 2].map((item) => (
                    <span className="skeleton-line" key={item} />
                  ))}
                </div>
              )}

              {selectedDoctor && (
                <div className="selected-doctor">
                  <div className="doctor-avatar" aria-hidden="true">
                    <Stethoscope size={20} />
                  </div>
                  <div className="doctor-summary">
                    <strong>{selectedDoctor.name}</strong>
                    <span>{selectedDoctor.specialization}</span>
                  </div>
                  <span
                    className={`availability-pill ${
                      selectedDoctor.isAvailable ? 'is-available' : 'is-unavailable'
                    }`}
                  >
                    {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              )}
            </div>

            <div className="booking-field">
              <label htmlFor="appointmentDate">
                <CalendarDays size={16} aria-hidden="true" />
                Appointment date
              </label>
              <input
                id="appointmentDate"
                min={MIN_BOOKING_DATE}
                onChange={(event) => updateForm('date', event.target.value)}
                required
                type="date"
                value={form.date}
              />
            </div>

            <div className="booking-field">
              <label htmlFor="timeSlot">
                <Clock3 size={16} aria-hidden="true" />
                Time slot
              </label>
              <select
                id="timeSlot"
                onChange={(event) => updateForm('timeSlot', event.target.value)}
                required
                value={form.timeSlot}
              >
                <option value="">Choose a time</option>
                {TIME_SLOTS.map((timeSlot) => (
                  <option key={timeSlot} value={timeSlot}>
                    {timeSlot}
                  </option>
                ))}
              </select>
            </div>

            <div className="booking-field booking-field-wide">
              <label htmlFor="visitType">Visit type</label>
              <select
                id="visitType"
                onChange={(event) => updateForm('visitType', event.target.value)}
                required
                value={form.visitType}
              >
                <option value="in-person">In-person</option>
                <option value="video">Video</option>
              </select>
            </div>
          </div>

          <button
            className="booking-submit"
            disabled={isLoadingDoctors || isSubmitting || doctors.length === 0}
            type="submit"
          >
            {isSubmitting && <span className="loading-spinner" aria-hidden="true" />}
            {isSubmitting ? 'Booking appointment…' : 'Confirm appointment'}
          </button>
        </form>

        <aside className="booking-summary-card" aria-label="Appointment summary">
          <div className="summary-top">
            <span className="summary-icon" aria-hidden="true">
              {form.visitType === 'video' ? <Video size={20} /> : <Stethoscope size={20} />}
            </span>
            <div>
              <span className="summary-label">VISIT SUMMARY</span>
              <h2>Your appointment</h2>
            </div>
          </div>

          <div className="summary-details">
            <div>
              <span>Doctor</span>
              <strong>{selectedDoctor?.name || 'Not selected'}</strong>
            </div>
            <div>
              <span>Availability</span>
              <strong>
                {selectedDoctor
                  ? selectedDoctor.isAvailable
                    ? 'Available'
                    : 'Unavailable'
                  : '—'}
              </strong>
            </div>
            <div>
              <span>Visit type</span>
              <strong>{form.visitType === 'video' ? 'Video' : 'In-person'}</strong>
            </div>
            {selectedDoctor && (
              <div>
                <span>Consultation fee</span>
                <strong>₹{selectedDoctor.consultationFee.toLocaleString('en-IN')}</strong>
              </div>
            )}
          </div>

          <div className="payable-row">
            <span>Payable fee</span>
            <strong>
              {payableFee === null
                ? '—'
                : `₹${payableFee.toLocaleString('en-IN')}`}
            </strong>
          </div>
          <p className="fee-note">
            {form.visitType === 'video'
              ? 'Video consultation includes 20% off the standard fee.'
              : 'Final fee is confirmed by the clinic at booking.'}
          </p>
        </aside>
      </div>
    </main>
  )
}

export default BookAppointmentPage
