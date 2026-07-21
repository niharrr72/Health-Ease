import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'

const MyAppointments = () => {
  const { backendUrl, token, getDoctorsData } = useContext(AppContext)
  const navigate = useNavigate()
  const { doctors } = useContext(AppContext)
  const [appointments, setAppointments] = useState([])
  const [payment, setPayment] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('') // 'cash' or 'upi'
  const [upiQrCode, setUpiQrCode] = useState('')

  const months = [" ", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

  const slotDateFormat = (slotDate) => {
    const [day, month, year] = slotDate.split('_')
    return `${day} ${months[Number(month)]} ${year}`
  }

  // Helper function to parse slot date (format: DD_MM_YYYY)
  const parseSlotDate = (slotDate, slotTime) => {
    const [day, month, year] = slotDate.split('_')
    const appointmentDate = new Date(year, Number(month) - 1, Number(day))

    // Parse time (e.g., "10:00 AM")
    if (slotTime) {
      const timeParts = slotTime.match(/(\d+):(\d+)\s*(AM|PM)?/i)
      if (timeParts) {
        let hours = parseInt(timeParts[1])
        const minutes = parseInt(timeParts[2])
        const period = timeParts[3]

        if (period) {
          if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12
          if (period.toUpperCase() === 'AM' && hours === 12) hours = 0
        }

        appointmentDate.setHours(hours, minutes, 0, 0)
      }
    }

    return appointmentDate
  }

  // Helper function to check if appointment date has passed
  const isAppointmentPast = (slotDate, slotTime) => {
    return parseSlotDate(slotDate, slotTime) < new Date()
  }

  // Get appointment status considering date
  const getAppointmentStatus = (apt) => {
    if (apt.cancelled) return 'cancelled'
    if (apt.isCompleted) return 'completed'
    if (isAppointmentPast(apt.slotDate, apt.slotTime)) return 'completed'
    return 'pending'
  }

  // Sort appointments: pending first, then completed
  const getSortedAppointments = () => {
    return [...appointments].sort((a, b) => {
      const statusA = getAppointmentStatus(a)
      const statusB = getAppointmentStatus(b)

      // Pending appointments come first
      if (statusA === 'pending' && statusB !== 'pending') return -1
      if (statusA !== 'pending' && statusB === 'pending') return 1

      // For same status, sort by date
      const dateA = parseSlotDate(a.slotDate, a.slotTime)
      const dateB = parseSlotDate(b.slotDate, b.slotTime)

      if (statusA === 'pending') {
        return dateA - dateB // Upcoming first for pending
      }
      return dateB - dateA // Most recent first for completed
    })
  }

  // Getting User Appointments Data Using API
  const getUserAppointments = async () => {
    try {

      const { data } = await axios.get(backendUrl + '/api/user/appointments', { headers: { token } })
      setAppointments(data.appointments.reverse())

    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  // Function to cancel appointment Using API
  const cancelAppointment = async (appointmentId) => {

    try {

      const { data } = await axios.post(backendUrl + '/api/user/cancel-appointment', { appointmentId }, { headers: { token } })

      if (data.success) {
        toast.success(data.message)
        getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }

    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }

  }

  // Fetch Settings to get UPI QR Code
  const getSettings = async () => {
    try {
      const { data } = await axios.get(backendUrl + '/api/user/settings')
      if (data.success && data.settings) {
        setUpiQrCode(data.settings.upiQrCode)
      }
    } catch (error) {
      console.log(error)
    }
  }

  // Function to mark payment as paid
  const markAsPaid = async (appointmentId) => {
    try {
      const { data } = await axios.post(backendUrl + '/api/user/mark-paid', { appointmentId }, { headers: { token } })
      if (data.success) {
        toast.success(data.message)
        getUserAppointments()
        setPayment('')
        setPaymentMethod('')
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (token) {
      getUserAppointments()
      getSettings()
    }
  }, [token])

  // Generate appointment data from doctors
  useEffect(() => {
    if (doctors.length) {
      const generatedAppointments = doctors.slice(0, 3).map((doc, idx) => ({
        _id: `appointment_${idx}`,
        docData: {
          name: doc.name,
          speciality: doc.speciality,
          image: doc.image,
          address: doc.address || { line1: "Street X", line2: "City Y" }
        },
        slotDate: `12_0${idx + 1}_2025`,
        slotTime: `${10 + idx}:00 AM`,
        payment: idx === 1,         // Simulate second one as paid
        isCompleted: idx === 2,     // Simulate third one as completed
        cancelled: false
      }))
      setAppointments(generatedAppointments)
    }
  }, [doctors])




  return (
    <div>
      <p className='pb-3 mt-12 text-lg font-medium text-gray-600 border-b'>My appointments</p>
      <div className=''>
        {getSortedAppointments().map((item, index) => {
          const status = getAppointmentStatus(item)
          const isPast = status === 'completed' || status === 'cancelled'

          return (
            <div key={index} className='grid grid-cols-[1fr_2fr] gap-4 sm:flex sm:gap-6 py-4 border-b'>
              <div>
                <img className='w-36 bg-[#EAEFFF]' src={item.docData.image} alt="" />
              </div>
              <div className='flex-1 text-sm text-[#5E5E5E]'>
                <p className='text-[#262626] text-base font-semibold'>{item.docData.name}</p>
                <p>{item.docData.speciality}</p>
                <p className='text-[#464646] font-medium mt-1'>Address:</p>
                <p className=''>{item.docData.address.line1}</p>
                <p className=''>{item.docData.address.line2}</p>
                <p className=' mt-1'><span className='text-sm text-[#3C3C3C] font-medium'>Date & Time:</span> {slotDateFormat(item.slotDate)} |  {item.slotTime}</p>
              </div>
              <div></div>
              <div className='flex flex-col gap-2 justify-end text-sm text-center'>
                {/* Show payment options only for pending/future appointments */}
                {status === 'pending' && !item.payment && payment !== item._id && <button onClick={() => setPayment(item._id)} className='text-[#696969] sm:min-w-48 py-2 border rounded hover:bg-primary hover:text-white transition-all duration-300'>Pay Now</button>}
                
                {status === 'pending' && !item.payment && payment === item._id && !paymentMethod && (
                  <div className='flex flex-col gap-2'>
                    <button onClick={() => setPaymentMethod('cash')} className='text-[#696969] sm:min-w-48 py-2 border rounded hover:bg-green-100 hover:text-green-700 transition-all duration-300'>Pay via Cash</button>
                    <button onClick={() => setPaymentMethod('upi')} className='text-[#696969] sm:min-w-48 py-2 border rounded hover:bg-blue-100 hover:text-blue-700 transition-all duration-300'>Pay via UPI</button>
                    <button onClick={() => setPayment('')} className='text-sm text-gray-400 underline mt-1'>Cancel</button>
                  </div>
                )}

                {status === 'pending' && !item.payment && payment === item._id && paymentMethod === 'cash' && (
                  <div className='flex flex-col gap-2 items-center bg-gray-50 p-2 rounded border'>
                    <p className='text-sm text-gray-700 font-medium'>Please pay cash at the clinic.</p>
                    <button onClick={() => markAsPaid(item._id)} className='bg-primary text-white sm:min-w-48 py-2 rounded transition-all duration-300 mt-2'>Confirm Cash Payment</button>
                    <button onClick={() => setPaymentMethod('')} className='text-sm text-gray-400 underline'>Back</button>
                  </div>
                )}

                {status === 'pending' && !item.payment && payment === item._id && paymentMethod === 'upi' && (
                  <div className='flex flex-col gap-2 items-center bg-gray-50 p-2 rounded border'>
                    {upiQrCode ? (
                      <>
                        <p className='text-sm text-gray-700 font-medium'>Scan to Pay</p>
                        <img src={upiQrCode} alt="UPI QR Code" className='w-32 h-32 object-contain' />
                        <button onClick={() => markAsPaid(item._id)} className='bg-primary text-white sm:min-w-48 py-2 rounded transition-all duration-300 mt-2'>Mark as Paid</button>
                      </>
                    ) : (
                      <p className='text-sm text-gray-500'>UPI not configured yet. Please pay by cash.</p>
                    )}
                    <button onClick={() => setPaymentMethod('')} className='text-sm text-gray-400 underline mt-1'>Back</button>
                  </div>
                )}
                {status === 'pending' && item.payment && <button className='sm:min-w-48 py-2 border rounded text-[#696969]  bg-[#EAEFFF]'>Paid</button>}

                {/* Show Completed status for past appointments */}
                {status === 'completed' && <button className='sm:min-w-48 py-2 border border-green-500 rounded text-green-500'>Completed</button>}

                {/* Cancel button only for pending/future appointments */}
                {status === 'pending' && <button onClick={() => cancelAppointment(item._id)} className='text-[#696969] sm:min-w-48 py-2 border rounded hover:bg-red-600 hover:text-white transition-all duration-300'>Cancel appointment</button>}

                {/* Show cancelled status */}
                {status === 'cancelled' && <button className='sm:min-w-48 py-2 border border-red-500 rounded text-red-500'>Appointment cancelled</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MyAppointments
