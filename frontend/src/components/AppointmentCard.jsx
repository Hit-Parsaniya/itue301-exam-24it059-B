import { Video } from 'lucide-react'

const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked in',
  'in-consultation': 'In consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function formatAppointmentDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  const day = String(date.getUTCDate()).padStart(2, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const year = date.getUTCFullYear()
  return `${day}/${month}/${year}`
}

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  isCancelling = false,
}) {
  const statusLabel = STATUS_LABELS[status] || status

  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <span className="appointment-number-label">APPOINTMENT</span>
          <h2>{appointmentNo}</h2>
        </div>
        <span className={`appointment-status status-${status}`}>
          {statusLabel}
        </span>
      </div>

      <div className="appointment-card-details">
        <div className="appointment-doctor">
          <span className="appointment-detail-label">Doctor</span>
          <strong>{doctorName}</strong>
        </div>
        <div>
          <span className="appointment-detail-label">Date</span>
          <strong>{formatAppointmentDate(date)}</strong>
        </div>
        <div>
          <span className="appointment-detail-label">Time</span>
          <strong>{timeSlot}</strong>
        </div>
        <div>
          <span className="appointment-detail-label">Visit type</span>
          <strong className="appointment-visit-type">
            {visitType === 'video' ? (
              <>
                Video <span className="video-tag"><Video size={12} /> VIDEO</span>
              </>
            ) : (
              'In-person'
            )}
          </strong>
        </div>
        <div>
          <span className="appointment-detail-label">Fee</span>
          <strong>₹{Number(fee).toLocaleString('en-IN')}</strong>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-card-actions">
          <button
            className="appointment-cancel-button"
            disabled={isCancelling}
            onClick={() => onCancel(appointmentNo)}
            type="button"
          >
            {isCancelling ? 'Cancelling…' : 'Cancel appointment'}
          </button>
        </div>
      )}
    </article>
  )
}

export default AppointmentCard
