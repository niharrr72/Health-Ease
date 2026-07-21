import React, { useContext, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AppContext } from './context/AppContext'
import { assets } from './assets/assets'
import axios from 'axios'
import { toast } from 'react-toastify'
import bgImage from './assets/bg_image.jpg'

const Appointment = () => {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { doctors, token, backendUrl, currencySymbol, getDoctorsData } = useContext(AppContext)
  const [docInfo, setDocInfo] = useState(null)
  const [loading, setLoading] = useState(false)

  // Booking State
  const [bookingDay, setBookingDay] = useState(0) // 0=Sunday, etc. (Actually typical js getDay())
  // Let's align with the next 7 days logic?
  // User selects "Day" from a dropdown of next 7 days? Or just 0-6 relative to week?
  // "patient can view the schedule... of that week".
  // Let's show specific dates for next 7 days.
  const [selectedDateIndex, setSelectedDateIndex] = useState(0)
  const [bookingTime, setBookingTime] = useState('')

  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

  useEffect(() => {
    if (doctors.length > 0) {
      const doc = doctors.find(doc => doc._id === docId)
      if (doc) {
        setDocInfo(doc)
      } else {
        // Handle not found
        navigate('/patient-dashboard')
      }
    }
  }, [doctors, docId, navigate])

  const getDates = () => {
    const dates = []
    const today = new Date()
    for (let i = 0; i < 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      dates.push(date)
    }
    return dates
  }

  const availableDates = getDates()

  const parseTime = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number)
    return h * 60 + m
  }

  const formatTime = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`
  }

  const getOccupiedSlots = (dateIndex) => {
    if (!docInfo) return []
    const date = availableDates[dateIndex]
    const dayOfWeek = date.getDay()
    const dateString = date.toISOString().split('T')[0]

    let occupied = []

    // 1. Doctor's Schedule Blocks (Activities)
    if (docInfo.schedule && docInfo.schedule[dayOfWeek] && Array.isArray(docInfo.schedule[dayOfWeek])) {
      docInfo.schedule[dayOfWeek].forEach(block => {
        if (!block.startTime || !block.endTime) return

        occupied.push({
          type: 'Doctor Activity',
          startTime: block.startTime,
          endTime: block.endTime,
          description: block.description || 'Doctor Busy'
        })
      })
    }

    // 2. Booked Appointments
    if (docInfo.slots_booked && docInfo.slots_booked[dateString]) {
      docInfo.slots_booked[dateString].forEach(timeStr => {
        if (!timeStr) return

        // Calculate end time (timeStr + 15 mins)
        const startMins = parseTime(timeStr)
        const endMins = startMins + 15
        const endH = Math.floor(endMins / 60)
        const endM = endMins % 60
        const endTimeStr = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`

        occupied.push({
          type: 'Appointment',
          startTime: timeStr,
          endTime: endTimeStr,
          description: 'Booked by Patient'
        })
      })
    }

    // Sort by start time
    return occupied.sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime))
  }

  const handleBook = async () => {
    if (!token) {
      toast.warn('Please login to book appointment')
      navigate('/login')
      return
    }
    if (!bookingTime) {
      toast.error('Please select a time')
      return
    }

    const date = availableDates[selectedDateIndex]
    const slotDate = date.toISOString().split('T')[0]

    // Collision Detection
    const occupied = getOccupiedSlots(selectedDateIndex)
    const reqStart = parseTime(bookingTime)
    const reqEnd = reqStart + 15

    // Time bounds: 8 AM to 11 PM
    if (reqStart < 8 * 60 || reqStart > 23 * 60) {
      toast.error('Booking time must be between 08:00 AM and 11:00 PM')
      return
    }

    // Check if passed time (for today)
    const now = new Date()
    if (date.toDateString() === now.toDateString()) {
      const currentMins = now.getHours() * 60 + now.getMinutes()
      if (reqStart < currentMins) {
        toast.error('Cannot book a time in the past')
        return
      }
    }

    let collision = false
    for (const slot of occupied) {
      const slotStart = parseTime(slot.startTime)
      const slotEnd = parseTime(slot.endTime)

      // Check overlap: (StartA < EndB) and (EndA > StartB)
      if (reqStart < slotEnd && reqEnd > slotStart) {
        collision = true
        break
      }
    }

    if (collision) {
      toast.error('Time slot is already occupied!')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(backendUrl + '/api/user/book-appointment', {
        docId: docInfo._id,
        slotDate,
        slotTime: bookingTime
      }, {
        headers: { token }
      })

      if (data.success) {
        toast.success('Appointment booked successfully!')
        getDoctorsData() // Refresh data
        setBookingTime('')
        // Navigate back to dashboard? Or stay?
        // User might want to see it in list.
        navigate('/patient-dashboard')
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setLoading(false)
    }
  }

  if (!docInfo) return <div className='p-8'>Loading doctor details...</div>

  return (
    <div className='fixed inset-0 overflow-y-auto z-50' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}>
      <div className='min-h-screen bg-black/60 pt-10 pb-10'>
        <div className='max-w-7xl mx-auto px-4 md:px-8'>
          <div className='flex flex-col md:flex-row gap-8'>

            {/* Left: Doctor Info & Booking Form */}
            <div className='w-full md:w-1/3 flex flex-col gap-6'>
              {/* Doctor Card */}
              <div className='bg-white/25 backdrop-blur-md border border-white/20 rounded-lg p-6 flex flex-col items-center shadow-lg text-white'>
                <img src={backendUrl + docInfo.image} className='w-32 h-32 rounded-full object-cover mb-4' alt="" />
                <h2 className='text-2xl font-bold text-white'>{docInfo.name}</h2>
                <p className='text-gray-200'>{docInfo.speciality}</p>
                <p className='text-sm text-gray-300 mt-2 text-center'>{docInfo.about}</p>
                <p className='mt-4 font-bold text-lg text-white'>{currencySymbol}{docInfo.fees} <span className='text-sm font-normal text-gray-300'>/ 15 min</span></p>
              </div>

              {/* Booking Form */}
              <div className='bg-white/25 backdrop-blur-md border border-white/20 rounded-lg p-6 shadow-lg text-white'>
                <h3 className='text-xl font-bold mb-4 text-white'>Book Appointment</h3>

                <div className='mb-4'>
                  <label className='block text-sm font-medium mb-1 text-gray-200'>Select Date</label>
                  <div className='flex gap-2 overflow-x-auto pb-2 scrollbar-hide'>
                    {availableDates.map((d, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedDateIndex(i)}
                        className={`flex-shrink-0 w-14 h-16 rounded-lg flex flex-col items-center justify-center border transition-all ${selectedDateIndex === i ? 'bg-primary text-white border-primary' : 'bg-white/10 border-white/20 hover:bg-white/20 text-white'}`}
                      >
                        <span className='text-xs font-medium'>{daysOfWeek[d.getDay()]}</span>
                        <span className='text-lg font-bold'>{d.getDate()}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className='mb-6'>
                  <label className='block text-sm font-medium mb-1 text-gray-200'>Start Time</label>
                  <input
                    type="time"
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className='w-full p-3 border rounded-lg outline-none bg-white/10 border-white/20 text-white focus:border-primary'
                  />
                  <p className='text-xs text-gray-300 mt-1'>Duration: 15 mins</p>
                </div>

                <button
                  onClick={handleBook}
                  disabled={loading}
                  className='w-full bg-primary text-white py-3 rounded-lg font-bold hover:scale-105 transition-all disabled:opacity-50'
                >
                  {loading ? 'Booking...' : 'Confirm Appointment'}
                </button>
              </div>
            </div>

            {/* Right: Occupied Schedule View */}
            <div className='w-full md:w-2/3'>
              <div className='bg-white/25 backdrop-blur-md border border-white/20 rounded-lg p-6 shadow-lg min-h-[500px] text-white'>
                <div className='flex justify-between items-center mb-6'>
                  <h3 className='text-xl font-bold text-white'>Occupied Schedule</h3>
                  <p className='text-gray-200 font-medium'>
                    {daysOfWeek[availableDates[selectedDateIndex].getDay()]}, {availableDates[selectedDateIndex].getDate()}
                  </p>
                </div>

                <p className='text-sm text-gray-200 mb-4 bg-yellow-500/20 p-3 rounded border border-yellow-500/30'>
                  <span className='font-bold text-yellow-300'>Note:</span> The list below shows times that are <strong>BUSY/OCCUPIED</strong>. Any time NOT in this list is available for booking.
                </p>

                <div className='space-y-3'>
                  {getOccupiedSlots(selectedDateIndex).length === 0 ? (
                    <div className='text-center py-20 text-gray-300'>
                      <p className='text-lg'>Entire day is free!</p>
                      <p className='text-sm'>No doctor activities or appointments.</p>
                    </div>
                  ) : (
                    getOccupiedSlots(selectedDateIndex).map((slot, i) => (
                      <div key={i} className={`p-4 rounded-lg flex justify-between items-center ${slot.type === 'Doctor Activity' ? 'bg-red-500/20 border border-red-500/30' : 'bg-orange-500/20 border border-orange-500/30'}`}>
                        <div>
                          <div className='flex items-baseline gap-2'>
                            <span className='font-bold text-lg text-white'>{formatTime(slot.startTime)}</span>
                            <span className='text-gray-300'>-</span>
                            <span className='font-bold text-lg text-white'>{formatTime(slot.endTime)}</span>
                          </div>
                          <p className='text-sm text-gray-200 mt-1'>{slot.type === 'Doctor Activity' ? 'Doctor Busy' : 'Already Booked'}</p>
                        </div>
                        <div className='px-3 py-1 bg-white/10 rounded border border-white/20 text-xs font-bold text-gray-200 uppercase tracking-wide'>
                          Occupied
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default Appointment
