import React, { useEffect, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { specialityData } from '../assets/assets'
import axios from 'axios'
import { toast } from 'react-toastify'
import bgImage from '../assets/bg_image.jpg'
import HealthEaseLogo from '../components/HealthEaseLogo'

const PatientDashboard = () => {
    const navigate = useNavigate()
    const { token, setToken, backendUrl, doctors, userData, currencySymbol, loadUserProfileData } = useContext(AppContext)
    const [activeTab, setActiveTab] = useState('profile')
    const [loading, setLoading] = useState(false)

    // Profile state
    const [profile, setProfile] = useState({
        name: '',
        email: '',
        phone: '',
        gender: '',
        dob: '',
        address: { line1: '', line2: '' }
    })
    // Appointments state
    const [myAppointments, setMyAppointments] = useState([])

    // Medical History state
    const [medicalHistory, setMedicalHistory] = useState([])
    const [newHistory, setNewHistory] = useState({ description: '', date: '' })
    const [editingHistoryId, setEditingHistoryId] = useState(null)

    // Prescriptions state
    const [prescriptions, setPrescriptions] = useState([])
    const [uploadingPrescription, setUploadingPrescription] = useState(false)

    // Booking state - restored
    const [selectedSpeciality, setSelectedSpeciality] = useState('')
    const [selectedDoctor, setSelectedDoctor] = useState(null)

    // Get specialities list
    const specialities = specialityData.map(item => item.speciality)

    // Derived state
    const filteredDoctors = selectedSpeciality
        ? doctors.filter(doc => doc.speciality.toLowerCase() === selectedSpeciality.toLowerCase() && doc.available)
        : doctors.filter(doc => doc.available)

    useEffect(() => {
        const userType = localStorage.getItem('userType')
        if (!token || userType !== 'patient') {
            navigate('/get-started')
            return
        }
        if (userData) {
            setProfile({
                name: userData.name || '',
                email: userData.email || '',
                phone: userData.phone || '',
                gender: userData.gender || '',
                dob: userData.dob || '',
                address: userData.address || { line1: '', line2: '' }
            })
            // Load medical history and prescriptions
            setMedicalHistory(userData.medicalHistory || [])
            setPrescriptions(userData.prescriptions || [])
        }
        loadMyAppointments()
    }, [token, userData])

    const loadMyAppointments = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/user/appointments', {
                headers: { token }
            })
            if (data.success) {
                setMyAppointments(data.appointments)
            }
        } catch (error) {
            console.error(error)
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('userType')
        setToken('')
        navigate('/')
    }

    const handleProfileUpdate = async (e) => {
        e.preventDefault()
        try {
            const { data } = await axios.post(backendUrl + '/api/user/update-profile', {
                name: profile.name,
                phone: profile.phone,
                gender: profile.gender,
                dob: profile.dob,
                address: profile.address
            }, {
                headers: { token }
            })
            if (data.success) {
                toast.success('Profile updated successfully!')
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }
    const [docSlots, setDocSlots] = useState([])
    const [slotIndex, setSlotIndex] = useState(0)
    const [slotTime, setSlotTime] = useState('')

    const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

    const getAvailableSlots = async (docId) => {
        setDocSlots([])
        setSlotIndex(0)
        setSlotTime('')

        const docInfo = doctors.find(doc => doc._id === docId)
        if (!docInfo || !docInfo.schedule) {
            return
        }

        // Get current date
        let today = new Date()
        let allSlots = []

        // Iterate for next 7 days
        for (let i = 0; i < 7; i++) {
            let currentDate = new Date(today)
            currentDate.setDate(today.getDate() + i)

            let dayOfWeek = currentDate.getDay() // 0 (Sun) to 6 (Sat)

            let daySlots = []
            const dayBlocks = docInfo.schedule[dayOfWeek] || []

            if (dayBlocks.length > 0) {
                dayBlocks.forEach(block => {
                    if (!block.isAvailable) return

                    let [startH, startM] = block.startTime.split(':').map(Number)
                    let [endH, endM] = block.endTime.split(':').map(Number)

                    let currentSlotDate = new Date(currentDate)
                    currentSlotDate.setHours(startH, startM, 0, 0)

                    let endSlotDate = new Date(currentDate)
                    endSlotDate.setHours(endH, endM, 0, 0)

                    // Loop for 15 min slots
                    while (currentSlotDate < endSlotDate) {
                        let formattedTime = currentSlotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

                        // Check if slot is booked
                        let dateString = currentDate.toISOString().split('T')[0] // YYYY-MM-DD

                        let isBooked = false
                        if (docInfo.slots_booked && docInfo.slots_booked[dateString]) {
                            if (docInfo.slots_booked[dateString].includes(formattedTime)) {
                                isBooked = true
                            }
                        }

                        // Also filter passed times for Today
                        if (today.getDate() === currentDate.getDate() && currentSlotDate < new Date()) {
                            isBooked = true // Mark past slots as inaccessible/booked
                        }

                        daySlots.push({
                            datetime: new Date(currentSlotDate),
                            time: formattedTime,
                            isBooked: isBooked
                        })

                        // Increment by 15 mins
                        currentSlotDate.setMinutes(currentSlotDate.getMinutes() + 15)
                    }
                })
            }

            allSlots.push({
                date: currentDate,
                slots: daySlots
            })
        }

        setDocSlots(allSlots)
    }

    const bookAppointment = async () => {
        if (!selectedDoctor) {
            toast.error('Please select a doctor')
            return
        }
        if (!docSlots[slotIndex] || !docSlots[slotIndex].slots || docSlots[slotIndex].slots.length === 0) {
            toast.error('No slots available for the selected day.')
            return
        }
        if (!slotTime) {
            toast.error('Please select a time slot')
            return
        }

        const date = docSlots[slotIndex].date
        const slotDate = date.toISOString().split('T')[0]

        setLoading(true)
        try {
            const { data } = await axios.post(backendUrl + '/api/user/book-appointment', {
                docId: selectedDoctor._id,
                slotDate,
                slotTime
            }, {
                headers: { token }
            })

            if (data.success) {
                toast.success('Appointment booked successfully!')
                setSelectedDoctor(null)
                setSlotTime('')
                getDoctorsData() // Refresh doctors to update slots_booked
                setActiveTab('appointments')
                loadMyAppointments()
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        } finally {
            setLoading(false)
        }
    }

    // ... helper
    const selectDoctor = (doc) => {
        setSelectedDoctor(doc)
        getAvailableSlots(doc._id)
    }

    const cancelAppointment = async (appointmentId) => {
        try {
            const { data } = await axios.post(backendUrl + '/api/user/cancel-appointment', {
                appointmentId
            }, {
                headers: { token }
            })
            if (data.success) {
                toast.success('Appointment cancelled')
                loadMyAppointments()
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    return (
        <div className='fixed inset-0 flex flex-col overflow-hidden' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
            <div className='absolute inset-0 bg-black/60 pointer-events-none'></div>

            {/* Header */}
            <div className='relative z-10 flex items-center justify-between px-8 py-4 bg-white/10 backdrop-blur-sm'>
                <div className='flex items-center gap-4'>
                    <HealthEaseLogo size="medium" />
                    <h1 className='text-2xl font-bold text-white'>Patient Dashboard</h1>
                </div>
                <div className='flex items-center gap-4'>
                    <span className='text-white/80'>{profile.name || 'Patient'}</span>
                    <button onClick={handleLogout} className='px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600'>
                        Logout
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className='relative z-10 flex gap-2 px-8 pt-4'>
                {['profile', 'book', 'appointments', 'medical-history', 'prescriptions'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-3 rounded-t-lg font-medium transition-all ${activeTab === tab
                            ? 'bg-white/25 backdrop-blur-md text-white border-t border-x border-white/20'
                            : 'bg-white/5 text-gray-300 hover:bg-white/10'
                            }`}
                    >
                        {tab === 'profile' && '👤 Profile'}
                        {tab === 'book' && '📅 Book Appointment'}
                        {tab === 'appointments' && '📋 My Appointments'}
                        {tab === 'medical-history' && '🏥 Medical History'}
                        {tab === 'prescriptions' && '💊 Prescriptions'}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className='relative z-10 flex-1 mx-8 mb-8 bg-white/25 backdrop-blur-md rounded-b-lg rounded-tr-lg overflow-auto border border-white/20 shadow-lg text-white'>

                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <form onSubmit={handleProfileUpdate} className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>My Profile</h2>

                        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Full Name</label>
                                <input
                                    type='text'
                                    value={profile.name}
                                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Email</label>
                                <input
                                    type='email'
                                    value={profile.email}
                                    disabled
                                    className='w-full p-3 border rounded-lg bg-white/5 border-white/10 text-gray-400'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Phone</label>
                                <input
                                    type='tel'
                                    value={profile.phone}
                                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                    placeholder='Enter phone number'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Gender</label>
                                <select
                                    value={profile.gender}
                                    onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary [&>option]:text-black'
                                >
                                    <option value=''>Select Gender</option>
                                    <option value='Male'>Male</option>
                                    <option value='Female'>Female</option>
                                    <option value='Other'>Other</option>
                                </select>
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Date of Birth</label>
                                <input
                                    type='date'
                                    value={profile.dob}
                                    onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Address Line 1</label>
                                <input
                                    type='text'
                                    value={profile.address.line1}
                                    onChange={(e) => setProfile({ ...profile, address: { ...profile.address, line1: e.target.value } })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                    placeholder='Street address'
                                />
                            </div>
                        </div>

                        <button type='submit' className='mt-6 px-8 py-3 bg-primary text-white rounded-lg hover:opacity-90'>
                            Save Changes
                        </button>
                    </form>
                )}

                {/* Book Appointment Tab */}
                {activeTab === 'book' && (
                    <div className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Book an Appointment</h2>

                        {/* Step 1: Select Speciality */}
                        <div className='mb-8'>
                            <h3 className='font-semibold mb-3 text-white'>1. Select Specialization</h3>
                            <div className='flex flex-wrap gap-2'>
                                <button
                                    onClick={() => setSelectedSpeciality('')}
                                    className={`px-4 py-2 rounded-full border transition-all ${!selectedSpeciality ? 'bg-primary text-white border-primary' : 'bg-white/10 text-gray-200 border-white/20 hover:bg-white/20'}`}
                                >
                                    All
                                </button>
                                {specialities.map(spec => (
                                    <button
                                        key={spec}
                                        onClick={() => setSelectedSpeciality(spec)}
                                        className={`px-4 py-2 rounded-full border transition-all ${selectedSpeciality === spec ? 'bg-primary text-white border-primary' : 'bg-white/10 text-gray-200 border-white/20 hover:bg-white/20'}`}
                                    >
                                        {spec}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Step 2: Select Doctor */}
                        <div className='mb-8'>
                            <h3 className='font-semibold mb-3 text-white'>2. Select Doctor</h3>
                            {filteredDoctors.length === 0 ? (
                                <p className='text-gray-300'>No doctors available</p>
                            ) : (
                                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                                    {filteredDoctors.map(doctor => (
                                        <div
                                            key={doctor._id}
                                            onClick={() => navigate(`/appointment/${doctor._id}`)}
                                            className='p-4 border rounded-lg cursor-pointer transition-all border-white/20 bg-white/5 hover:bg-white/10 hover:border-primary/50'
                                        >
                                            <img
                                                src={backendUrl + doctor.image}
                                                alt={doctor.name}
                                                className='w-20 h-20 rounded-full mx-auto mb-3 object-cover'
                                            />
                                            <h4 className='font-medium text-center text-white'>{doctor.name}</h4>
                                            <p className='text-sm text-gray-300 text-center'>{doctor.speciality}</p>
                                            <p className='text-sm text-primary text-center mt-1'>{currencySymbol}{doctor.fees}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Booking Slots */}
                        {selectedDoctor && (
                            <div className='bg-white/10 backdrop-blur-md rounded-lg border border-white/20 p-6 mt-8 shadow-sm'>
                                <h3 className='font-semibold text-lg mb-4 text-white'>Weekly Schedule</h3>
                                <p className='text-sm text-gray-300 mb-4'>Select an available time slot below.</p>

                                <div className='grid grid-cols-1 md:grid-cols-7 gap-4'>
                                    {docSlots.length > 0 && docSlots.map((dayItem, dayIdx) => (
                                        <div key={dayIdx} className='border border-white/20 rounded-lg overflow-hidden bg-white/5'>
                                            <div className={`p-3 text-center font-semibold border-b border-white/10 ${dayIdx === slotIndex ? 'bg-primary/20 text-primary-light' : 'bg-white/5 text-gray-200'}`}>
                                                <p>{daysOfWeek[new Date(dayItem.date).getDay()]}</p>
                                                <p className='text-sm font-normal'>{new Date(dayItem.date).getDate()}</p>
                                            </div>

                                            <div className='p-2 flex flex-col gap-2 max-h-[300px] overflow-y-auto custom-scrollbar'>
                                                {dayItem.slots.length === 0 ? (
                                                    <p className='text-xs text-center text-gray-400 py-4'>No slots</p>
                                                ) : (
                                                    dayItem.slots.map((slot, slotIdx) => (
                                                        <button
                                                            key={slotIdx}
                                                            onClick={() => {
                                                                if (slot.isBooked) {
                                                                    toast.error('Time slot is already occupied')
                                                                } else {
                                                                    setSlotIndex(dayIdx)
                                                                    setSlotTime(slot.time)
                                                                }
                                                            }}
                                                            className={`text-xs py-2 px-1 rounded border transition-all ${slot.isBooked
                                                                ? 'bg-red-500/20 text-red-300 border-red-500/30 cursor-not-allowed opacity-60'
                                                                : (slotIndex === dayIdx && slotTime === slot.time)
                                                                    ? 'bg-primary text-white border-primary shadow-md'
                                                                    : 'bg-white/10 text-gray-200 border-white/20 hover:border-white/40 hover:bg-white/20'
                                                                }`}
                                                        >
                                                            {slot.time.toLowerCase()}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={bookAppointment}
                                    disabled={loading || !slotTime}
                                    className='mt-8 bg-primary text-white text-sm font-medium px-8 py-3 rounded-full shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100'
                                >
                                    {loading ? 'Booking...' : 'Book Appointment'}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* My Appointments Tab */}
                {activeTab === 'appointments' && (
                    <div className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>My Appointments</h2>

                        {myAppointments.length === 0 ? (
                            <div className='text-center py-12 text-gray-300'>
                                <p className='text-xl'>No appointments yet</p>
                                <p className='mt-2'>Book your first appointment from the "Book Appointment" tab</p>
                            </div>
                        ) : (
                            <div className='space-y-4'>
                                {myAppointments.map((apt, index) => (
                                    <div key={index} className='flex items-center justify-between p-4 border border-white/20 rounded-lg hover:bg-white/5 bg-white/5'>
                                        <div className='flex items-center gap-4'>
                                            <img
                                                src={apt.docData?.image || 'https://via.placeholder.com/50'}
                                                alt=''
                                                className='w-12 h-12 rounded-full object-cover'
                                            />
                                            <div>
                                                <p className='font-medium text-white'>{apt.docData?.name || 'Doctor'}</p>
                                                <p className='text-sm text-gray-300'>{apt.docData?.speciality}</p>
                                                <p className='text-sm text-gray-400'>
                                                    {apt.slotDate} at {apt.slotTime}
                                                </p>
                                            </div>
                                        </div>
                                        <div className='flex items-center gap-4'>
                                            <span className={`px-3 py-1 rounded-full text-sm ${apt.cancelled ? 'bg-red-500/20 text-red-200 border border-red-500/30' :
                                                apt.isCompleted ? 'bg-green-500/20 text-green-200 border border-green-500/30' :
                                                    'bg-yellow-500/20 text-yellow-200 border border-yellow-500/30'
                                                }`}>
                                                {apt.cancelled ? 'Cancelled' : apt.isCompleted ? 'Completed' : 'Upcoming'}
                                            </span>
                                            <span className='text-white font-medium'>{currencySymbol}{apt.amount}</span>
                                            {!apt.cancelled && !apt.isCompleted && (
                                                <button
                                                    onClick={() => cancelAppointment(apt._id)}
                                                    className='px-4 py-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-all'
                                                >
                                                    Cancel
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Medical History Tab */}
                {activeTab === 'medical-history' && (
                    <div className='mx-8 p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Medical History</h2>

                        {/* Add New Entry Form */}
                        <h3 className='text-lg font-semibold mb-4 text-gray-200'>Add New Entry</h3>
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-4 mb-6'>
                            <div>
                                <label className='block text-sm font-medium mb-1 text-gray-200'>Description</label>
                                <textarea
                                    value={newHistory.description}
                                    onChange={(e) => setNewHistory({ ...newHistory, description: e.target.value })}
                                    className='w-full p-3 bg-white/10 border border-white/20 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                                    rows='3'
                                    placeholder='Describe your medical history...'
                                />
                            </div>
                            <div>
                                <label className='block text-sm font-medium mb-1 text-gray-200'>Date</label>
                                <input
                                    type='date'
                                    value={newHistory.date}
                                    onChange={(e) => setNewHistory({ ...newHistory, date: e.target.value })}
                                    className='w-full p-3 bg-white/10 border border-white/20 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                                />
                                <button
                                    onClick={async () => {
                                        if (!newHistory.description || !newHistory.date) {
                                            toast.error('Please provide description and date')
                                            return
                                        }
                                        try {
                                            const { data } = await axios.post(backendUrl + '/api/user/medical-history/add', {
                                                ...newHistory,
                                                userId: userData._id
                                            }, { headers: { token } })
                                            if (data.success) {
                                                toast.success('Medical history added!')
                                                setNewHistory({ description: '', date: '' })
                                                loadUserProfileData()
                                            } else {
                                                toast.error(data.message)
                                            }
                                        } catch (error) {
                                            toast.error(error.message)
                                        }
                                    }}
                                    className='mt-4 w-full px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-all'
                                >
                                    Add Entry
                                </button>
                            </div>
                        </div>

                        {/* History List */}
                        <div className='space-y-4'>
                            <h3 className='text-lg font-semibold text-gray-200'>History Entries</h3>
                            {medicalHistory.length === 0 ? (
                                <p className='text-gray-400'>No medical history entries yet.</p>
                            ) : (
                                medicalHistory.map((entry) => (
                                    <div key={entry._id} className='bg-white/5 p-4 rounded-lg border border-white/10'>
                                        {editingHistoryId === entry._id ? (
                                            <div className='space-y-3'>
                                                <textarea
                                                    value={entry.description}
                                                    onChange={(e) => setMedicalHistory(medicalHistory.map(h =>
                                                        h._id === entry._id ? { ...h, description: e.target.value } : h
                                                    ))}
                                                    className='w-full p-3 bg-white/10 border border-white/20 text-white rounded-lg'
                                                    rows='3'
                                                />
                                                <input
                                                    type='date'
                                                    value={entry.date instanceof Date ? entry.date.toISOString().split('T')[0] : entry.date.split('T')[0]}
                                                    onChange={(e) => setMedicalHistory(medicalHistory.map(h =>
                                                        h._id === entry._id ? { ...h, date: e.target.value } : h
                                                    ))}
                                                    className='w-full p-3 bg-white/10 border border-white/20 text-white rounded-lg'
                                                />
                                                <div className='flex gap-2'>
                                                    <button
                                                        onClick={async () => {
                                                            try {
                                                                const { data } = await axios.put(backendUrl + `/api/user/medical-history/update/${entry._id}`, {
                                                                    description: entry.description,
                                                                    date: entry.date,
                                                                    userId: userData._id
                                                                }, { headers: { token } })
                                                                if (data.success) {
                                                                    toast.success('Updated successfully!')
                                                                    setEditingHistoryId(null)
                                                                } else {
                                                                    toast.error(data.message)
                                                                }
                                                            } catch (error) {
                                                                toast.error(error.message)
                                                            }
                                                        }}
                                                        className='px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg'
                                                    >
                                                        Save
                                                    </button>
                                                    <button
                                                        onClick={() => setEditingHistoryId(null)}
                                                        className='px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg'
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className='flex justify-between items-start'>
                                                <div className='flex-1'>
                                                    <p className='text-white mb-2'>{entry.description}</p>
                                                    <p className='text-sm text-gray-400'>
                                                        Date: {new Date(entry.date).toLocaleDateString()}
                                                    </p>
                                                </div>
                                                <div className='flex gap-2'>
                                                    <button
                                                        onClick={() => setEditingHistoryId(entry._id)}
                                                        className='px-3 py-1 text-blue-400 hover:bg-blue-500/10 rounded'
                                                    >
                                                        ✏️ Edit
                                                    </button>
                                                    <button
                                                        onClick={async () => {
                                                            if (!window.confirm('Delete this entry?')) return
                                                            try {
                                                                const { data } = await axios.post(backendUrl + `/api/user/medical-history/delete/${entry._id}`, {
                                                                    userId: userData._id
                                                                }, {
                                                                    headers: { token }
                                                                })
                                                                if (data.success) {
                                                                    toast.success('Deleted successfully!')
                                                                    setMedicalHistory(medicalHistory.filter(h => h._id !== entry._id))
                                                                } else {
                                                                    toast.error(data.message)
                                                                }
                                                            } catch (error) {
                                                                toast.error(error.message)
                                                            }
                                                        }}
                                                        className='px-3 py-1 text-red-400 hover:bg-red-500/10 rounded'
                                                    >
                                                        🗑️ Delete
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* Prescriptions Tab */}
                {activeTab === 'prescriptions' && (
                    <div className='mx-8 p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Prescriptions</h2>

                        {/* Upload Section */}
                        <h3 className='text-lg font-semibold mb-4 text-gray-200'>Upload Prescription</h3>
                        <div className='flex items-center gap-4 mb-6'>
                            <input
                                type='file'
                                accept='image/*'
                                onChange={async (e) => {
                                    const file = e.target.files[0]
                                    if (!file) return

                                    setUploadingPrescription(true)
                                    const formData = new FormData()
                                    formData.append('prescription', file)
                                    formData.append('userId', userData._id)

                                    try {
                                        const { data } = await axios.post(backendUrl + '/api/user/prescriptions/upload', formData, {
                                            headers: {
                                                token,
                                                'Content-Type': 'multipart/form-data'
                                            }
                                        })
                                        if (data.success) {
                                            toast.success('Prescription uploaded!')
                                            loadUserProfileData()
                                        } else {
                                            toast.error(data.message)
                                        }
                                    } catch (error) {
                                        toast.error(error.message)
                                    } finally {
                                        setUploadingPrescription(false)
                                    }
                                }}
                                className='flex-1 p-3 bg-white/10 border border-white/20 text-white rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-500 file:text-white hover:file:bg-blue-600'
                                disabled={uploadingPrescription}
                            />
                            {uploadingPrescription && <span className='text-gray-300'>Uploading...</span>}
                        </div>

                        {/* Prescriptions Gallery */}
                        <div>
                            <h3 className='text-lg font-semibold mb-4 text-gray-200'>Uploaded Prescriptions</h3>
                            {prescriptions.length === 0 ? (
                                <p className='text-gray-400'>No prescriptions uploaded yet.</p>
                            ) : (
                                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                                    {prescriptions.map((prescription) => (
                                        <div key={prescription.filename || prescription._id} className='bg-white/5 p-4 rounded-lg border border-white/10'>
                                            <img
                                                src={backendUrl + '/uploads/' + prescription.filename}
                                                alt='Prescription'
                                                className='w-full h-48 object-cover rounded-lg mb-3'
                                            />
                                            <p className='text-sm text-gray-300 mb-2'>
                                                Uploaded: {new Date(prescription.uploadDate).toLocaleDateString()}
                                            </p>
                                            <button
                                                onClick={async () => {
                                                    if (!window.confirm('Delete this prescription?')) return
                                                    try {
                                                        const { data } = await axios.post(backendUrl + `/api/user/prescriptions/delete/${prescription.filename}`, {
                                                            userId: userData._id
                                                        }, {
                                                            headers: { token }
                                                        })
                                                        if (data.success) {
                                                            toast.success('Deleted successfully!')
                                                            setPrescriptions(prescriptions.filter(p => p.filename !== prescription.filename))
                                                        } else {
                                                            toast.error(data.message)
                                                        }
                                                    } catch (error) {
                                                        toast.error(error.message)
                                                    }
                                                }}
                                                className='w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all'
                                            >
                                                🗑️ Delete
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default PatientDashboard
