import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import api from '../services/api'

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked in',
  'in-consultation': 'In consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function DoctorPanel() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [doctor, setDoctor] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadDoctorDashboard() {
      try {
        const response = await api.get('/appointments/doctor', {
          signal: controller.signal,
        })
        const result = response.data?.data

        if (!result?.doctor || !Array.isArray(result.appointments)) {
          throw new Error('The server returned an invalid doctor dashboard.')
        }

        setDoctor(result.doctor)
        setAppointments(result.appointments)
      } catch (requestError) {
        if (requestError.code === 'ERR_CANCELED') return

        if (requestError.response?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }

        setError(
          requestError.userMessage ||
            requestError.message ||
            'Unable to load your doctor dashboard.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadDoctorDashboard()
    return () => controller.abort()
  }, [logout, navigate])

  async function updateAppointmentStatus(appointment) {
    const nextStatus = NEXT_STATUS[appointment.status]
    const appointmentId = appointment._id || appointment.id
    if (!nextStatus || !appointmentId || updatingAppointmentId) return

    setActionError('')
    setUpdatingAppointmentId(appointmentId)
    try {
      const response = await api.patch(
        `/appointments/${appointmentId}/status`,
        { status: nextStatus },
      )
      const updatedAppointment = response.data?.data?.appointment

      if (!updatedAppointment) {
        throw new Error('The server did not return the updated appointment.')
      }

      setAppointments((currentAppointments) =>
        currentAppointments.map((currentAppointment) =>
          (currentAppointment._id || currentAppointment.id) === appointmentId
            ? {
                ...currentAppointment,
                ...updatedAppointment,
                patientId: currentAppointment.patientId,
              }
            : currentAppointment,
        ),
      )
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setActionError(
        requestError.userMessage ||
          requestError.message ||
          'Unable to update this appointment. Please try again.',
      )
    } finally {
      setUpdatingAppointmentId('')
    }
  }

  return (
    <main className="doctor-panel">
      <header className="doctor-panel-heading">
        <div>
          <span className="booking-eyebrow">MEDISLOT CLINIC WORKSPACE</span>
          <h1>Doctor dashboard</h1>
          <p>Review your assigned appointments and update visit progress.</p>
        </div>
        <span className="doctor-heading-icon" aria-hidden="true">
          <Stethoscope size={24} />
        </span>
      </header>

      {loading && (
        <div className="doctor-dashboard-skeleton" role="status">
          <span className="sr-only">Loading your doctor tools…</span>
          <div aria-hidden="true" className="doctor-profile-skeleton">
            <span className="skeleton-avatar" />
            <div className="skeleton-profile-copy">
              <span className="skeleton-line skeleton-short" />
              <span className="skeleton-line skeleton-medium" />
              <span className="skeleton-line skeleton-short" />
            </div>
            <span className="skeleton-stat" />
            <span className="skeleton-stat" />
          </div>
          <div aria-hidden="true" className="doctor-list-skeleton">
            {[0, 1].map((item) => (
              <div className="doctor-card-skeleton" key={item}>
                <span className="skeleton-line skeleton-medium" />
                <span className="skeleton-line skeleton-wide" />
                <span className="skeleton-line skeleton-short" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && error && (
        <p className="doctor-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section className="doctor-profile-card" aria-label="Doctor information">
            <span className="doctor-profile-avatar" aria-hidden="true">
              <Stethoscope size={23} />
            </span>
            <div className="doctor-profile-main">
              <span className="doctor-profile-label">DOCTOR INFORMATION</span>
              <h2>{doctor.name}</h2>
              <p>{doctor.specialization}</p>
            </div>
            <div className="doctor-profile-stat">
              <span>Consultation fee</span>
              <strong>₹{doctor.consultationFee.toLocaleString('en-IN')}</strong>
            </div>
            <div className="doctor-profile-stat">
              <span>Availability</span>
              <strong
                className={
                  doctor.isAvailable
                    ? 'doctor-availability is-available'
                    : 'doctor-availability is-unavailable'
                }
              >
                {doctor.isAvailable ? 'Available' : 'Unavailable'}
              </strong>
            </div>
          </section>

          <section className="doctor-appointments-panel">
            <div className="doctor-appointments-heading">
              <div>
                <span className="doctor-profile-label">CARE COORDINATION</span>
                <h2>Appointment status updates</h2>
              </div>
              <span className="doctor-appointment-count">
                {appointments.length} assigned
              </span>
            </div>

            {actionError && (
              <p className="doctor-error doctor-action-error" role="alert">
                {actionError}
              </p>
            )}

            {appointments.length > 0 ? (
              <div className="doctor-appointment-list">
                {appointments.map((appointment) => {
                  const appointmentId = appointment._id || appointment.id
                  const nextStatus = NEXT_STATUS[appointment.status]
                  const isUpdating = updatingAppointmentId === appointmentId

                  return (
                    <article
                      className="doctor-appointment-card"
                      key={appointmentId || appointment.appointmentNo}
                    >
                      <div className="doctor-appointment-card-heading">
                        <div>
                          <span className="appointment-number-label">
                            APPOINTMENT
                          </span>
                          <h3>{appointment.appointmentNo}</h3>
                        </div>
                        <span
                          className={`appointment-status status-${appointment.status}`}
                        >
                          {STATUS_LABELS[appointment.status] || appointment.status}
                        </span>
                      </div>

                      <div className="doctor-appointment-meta">
                        <span>
                          <UserRound size={15} aria-hidden="true" />
                          {appointment.patientId?.name || 'Patient'}
                        </span>
                        <span>
                          <CalendarDays size={15} aria-hidden="true" />
                          {formatDate(appointment.date)}
                        </span>
                        <span>
                          <Clock3 size={15} aria-hidden="true" />
                          {appointment.timeSlot}
                        </span>
                        <span>{appointment.visitType === 'video' ? 'Video' : 'In-person'}</span>
                      </div>

                      {nextStatus && (
                        <div className="doctor-appointment-action">
                          <span>
                            Next: {STATUS_LABELS[nextStatus]}
                          </span>
                          <button
                            className="doctor-status-button"
                            disabled={Boolean(updatingAppointmentId)}
                            onClick={() => updateAppointmentStatus(appointment)}
                            type="button"
                          >
                            {isUpdating ? (
                              <>
                                <span className="loading-spinner" aria-hidden="true" />
                                Updating…
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={16} aria-hidden="true" />
                                Update status
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="doctor-empty-state">
                <h3>No assigned appointments</h3>
                <p>New appointments assigned to you will appear here.</p>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default DoctorPanel
