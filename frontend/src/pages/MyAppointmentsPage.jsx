import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ClipboardList } from 'lucide-react'
import AppointmentCard from '../components/AppointmentCard'
import { useAuth } from '../context/useAuth'
import api from '../services/api'

const STATUS_FILTERS = [
  ['all', 'All'],
  ['booked', 'Booked'],
  ['checked-in', 'Checked in'],
  ['in-consultation', 'In consultation'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
]

const VISIT_FILTERS = [
  ['all', 'All'],
  ['in-person', 'In-person'],
  ['video', 'Video'],
]

const LOAD_ERROR = 'Unable to load your appointments. Please try again.'

function MyAppointmentsPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [visitFilter, setVisitFilter] = useState('all')
  const [cancellingAppointmentNo, setCancellingAppointmentNo] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadAppointments() {
      try {
        const response = await api.get('/appointments/my', {
          signal: controller.signal,
        })
        const result = response.data?.data?.appointments

        if (!Array.isArray(result)) {
          throw new Error('Invalid appointments response')
        }

        setAppointments(result)
      } catch (requestError) {
        if (requestError.code === 'ERR_CANCELED') return

        if (requestError.response?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }

        setError(LOAD_ERROR)
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadAppointments()
    return () => controller.abort()
  }, [logout, navigate])

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((appointment) => {
        const matchesStatus =
          statusFilter === 'all' || appointment.status === statusFilter
        const matchesVisit =
          visitFilter === 'all' || appointment.visitType === visitFilter
        return matchesStatus && matchesVisit
      }),
    [appointments, statusFilter, visitFilter],
  )

  async function handleCancel(appointmentNo) {
    if (cancellingAppointmentNo) return

    const currentAppointment = appointments.find(
      (appointment) => appointment.appointmentNo === appointmentNo,
    )
    const appointmentId = currentAppointment?._id || currentAppointment?.id

    if (!appointmentId) {
      setCancelError('Unable to identify this appointment. Please refresh the page.')
      return
    }

    setCancelError('')
    setCancellingAppointmentNo(appointmentNo)
    try {
      const response = await api.patch(
        `/appointments/${appointmentId}/cancel`,
      )
      const cancelledAppointment = response.data?.data?.appointment

      if (!cancelledAppointment) {
        throw new Error('The server did not return the cancelled appointment.')
      }

      setAppointments((currentAppointments) =>
        currentAppointments.map((appointment) =>
          appointment.appointmentNo === appointmentNo
            ? {
                ...appointment,
                ...cancelledAppointment,
                doctorId: appointment.doctorId,
              }
            : appointment,
        ),
      )
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setCancelError(
        requestError.userMessage ||
          requestError.message ||
          'Unable to cancel this appointment. Please try again.',
      )
    } finally {
      setCancellingAppointmentNo('')
    }
  }

  return (
    <main className="appointments-page">
      <header className="appointments-heading">
        <div>
          <span className="booking-eyebrow">YOUR CARE AT A GLANCE</span>
          <h1>My appointments</h1>
          <p>Review upcoming visits and manage your bookings.</p>
        </div>
        <span className="appointments-heading-icon" aria-hidden="true">
          <CalendarDays size={23} />
        </span>
      </header>

      <section className="appointments-panel" aria-label="Your appointments">
        <div className="appointments-toolbar">
          <div className="appointments-count">
            <ClipboardList size={18} aria-hidden="true" />
            <span>
              {loading ? 'Appointments' : `${appointments.length} appointments`}
            </span>
          </div>
          <div className="appointment-filters">
            <label>
              <span>Status</span>
              <select
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                {STATUS_FILTERS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Visit type</span>
              <select
                onChange={(event) => setVisitFilter(event.target.value)}
                value={visitFilter}
              >
                {VISIT_FILTERS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading && (
          <div className="appointment-skeleton-list" role="status">
            <span className="sr-only">Loading your appointments…</span>
            {[0, 1, 2].map((item) => (
              <article
                aria-hidden="true"
                className="appointment-skeleton"
                key={item}
              >
                <div className="skeleton-card-heading">
                  <span className="skeleton-line skeleton-id" />
                  <span className="skeleton-line skeleton-status" />
                </div>
                <div className="skeleton-card-details">
                  {[0, 1, 2, 3, 4].map((detail) => (
                    <span className="skeleton-line" key={detail} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="appointments-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && cancelError && (
          <p className="appointments-error" role="alert">
            {cancelError}
          </p>
        )}

        {!loading && !error && !appointments.length && (
          <div className="appointments-empty">
            <span className="appointments-empty-icon" aria-hidden="true">
              <CalendarDays size={22} />
            </span>
            <h2>No appointments yet</h2>
            <p>Your booked appointments will appear here.</p>
          </div>
        )}

        {!loading && !error && appointments.length > 0 && (
          filteredAppointments.length > 0 ? (
            <div className="appointment-list">
              {filteredAppointments.map((appointment) => (
                <AppointmentCard
                  appointmentNo={appointment.appointmentNo}
                  date={appointment.date}
                  doctorName={appointment.doctorId?.name || 'Doctor'}
                  fee={appointment.fee}
                  isCancelling={
                    cancellingAppointmentNo === appointment.appointmentNo
                  }
                  key={appointment._id || appointment.appointmentNo}
                  onCancel={handleCancel}
                  status={appointment.status}
                  timeSlot={appointment.timeSlot}
                  visitType={appointment.visitType}
                />
              ))}
            </div>
          ) : (
            <div className="appointments-empty filtered-empty">
              <h2>No matching appointments</h2>
              <p>Try changing one or both filters.</p>
            </div>
          )
        )}
      </section>
    </main>
  )
}

export default MyAppointmentsPage
