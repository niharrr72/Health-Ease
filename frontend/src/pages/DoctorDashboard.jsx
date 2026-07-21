import React, { useEffect, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import bgImage from '../assets/bg_image.jpg'
import HealthEaseLogo from '../components/HealthEaseLogo'

const DoctorDashboard = () => {
    const navigate = useNavigate()
    const { token, setToken, backendUrl } = useContext(AppContext)
    const [activeTab, setActiveTab] = useState('profile')
    const [loading, setLoading] = useState(true)

    // Profile state
    const [profile, setProfile] = useState({
        name: '',
        email: '',
        image: '',
        speciality: 'General Physician',
        degree: 'MBBS',
        experience: '1 Year',
        fees: 500,
        about: '',
        available: true,
        address: { line1: '', line2: '' }
    })

    // Image upload state
    const [imageFile, setImageFile] = useState(null)
    const [imagePreview, setImagePreview] = useState('')

    // Schedule state - 7 days with time blocks
    const [schedule, setSchedule] = useState({
        0: [], // Sunday
        1: [], // Monday
        2: [], // Tuesday
        3: [], // Wednesday
        4: [], // Thursday
        5: [], // Friday
        6: []  // Saturday
    })

    // New block form state
    const [newBlock, setNewBlock] = useState({
        day: 1,
        startTime: '09:00',
        endTime: '17:00',
        description: '', // Added description
        isAvailable: true
    })

    // Appointments state
    const [appointments, setAppointments] = useState([])

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

    // Helper function to check if appointment date has passed
    const isAppointmentPast = (slotDate, slotTime) => {
        // Parse date in format YYYY-MM-DD or similar
        const appointmentDate = new Date(slotDate)

        // Parse time (e.g., "03:45" or "3:45 PM")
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

        return appointmentDate < new Date()
    }

    // Get appointment status considering date
    const getAppointmentStatus = (apt) => {
        if (apt.cancelled) return 'cancelled'
        if (apt.isCompleted) return 'completed'
        if (isAppointmentPast(apt.slotDate, apt.slotTime)) return 'completed'
        return 'pending'
    }

    // Sort appointments: pending first, then completed
    const sortedAppointments = [...appointments].sort((a, b) => {
        const statusA = getAppointmentStatus(a)
        const statusB = getAppointmentStatus(b)

        // Pending appointments come first
        if (statusA === 'pending' && statusB !== 'pending') return -1
        if (statusA !== 'pending' && statusB === 'pending') return 1

        // For same status, sort by date (newest first for pending, oldest first for completed)
        const dateA = new Date(a.slotDate)
        const dateB = new Date(b.slotDate)

        if (statusA === 'pending') {
            return dateA - dateB // Upcoming first for pending
        }
        return dateB - dateA // Most recent first for completed
    })

    useEffect(() => {
        const userType = localStorage.getItem('userType')
        if (!token || userType !== 'doctor') {
            navigate('/get-started')
            return
        }
        loadDoctorProfile()
        loadAppointments()
    }, [token])

    const loadDoctorProfile = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/doctor/profile', {
                headers: { dtoken: token }
            })
            if (data.success) {
                setProfile(data.profileData)
                // Ensure schedule is properly initialized
                if (data.profileData.schedule && typeof data.profileData.schedule === 'object') {
                    // Make sure each day is an array
                    const normalizedSchedule = {}
                    for (let day = 0; day <= 6; day++) {
                        normalizedSchedule[day] = Array.isArray(data.profileData.schedule[day])
                            ? data.profileData.schedule[day]
                            : []
                    }
                    setSchedule(normalizedSchedule)
                } else {
                    // Initialize empty schedule if none exists
                    setSchedule({
                        0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: []
                    })
                }
                // Set image preview from server with BACKEND URL
                if (data.profileData.image) {
                    setImagePreview(backendUrl + data.profileData.image)
                }
            }
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const loadAppointments = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/doctor/appointments', {
                headers: { dtoken: token }
            })
            if (data.success) {
                setAppointments(data.appointments)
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
            const formData = new FormData()
            formData.append('name', profile.name)
            formData.append('speciality', profile.speciality)
            formData.append('degree', profile.degree)
            formData.append('experience', profile.experience)
            formData.append('fees', profile.fees)
            formData.append('address', JSON.stringify(profile.address))
            formData.append('available', profile.available)
            formData.append('about', profile.about)
            formData.append('schedule', JSON.stringify(schedule))

            // Append image if selected
            if (imageFile) {
                formData.append('image', imageFile)
            }

            const { data } = await axios.post(backendUrl + '/api/doctor/update-profile', formData, {
                headers: {
                    dtoken: token,
                    'Content-Type': 'multipart/form-data'
                }
            })
            if (data.success) {
                toast.success('Profile updated successfully!')
                loadDoctorProfile() // Reload to get updated image
                setImageFile(null) // Clear file input
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    const handleImageChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            setImageFile(file)
            // Create preview
            const reader = new FileReader()
            reader.onloadend = () => {
                setImagePreview(reader.result)
            }
            reader.readAsDataURL(file)
        }
    }

    const saveSchedule = async (newSchedule) => {
        try {
            const formData = new FormData()
            formData.append('name', profile.name)
            formData.append('speciality', profile.speciality)
            formData.append('degree', profile.degree)
            formData.append('experience', profile.experience)
            formData.append('fees', profile.fees)
            formData.append('address', JSON.stringify(profile.address))
            formData.append('available', profile.available)
            formData.append('about', profile.about)
            formData.append('schedule', JSON.stringify(newSchedule))

            const { data } = await axios.post(backendUrl + '/api/doctor/update-profile', formData, {
                headers: {
                    dtoken: token,
                    'Content-Type': 'multipart/form-data'
                }
            })
            if (!data.success) {
                toast.error(data.message)
            }
        } catch (error) {
            console.error(error)
            toast.error('Failed to save schedule')
        }
    }

    const addTimeBlock = () => {
        const day = newBlock.day
        const block = {
            id: Date.now(),
            startTime: newBlock.startTime,
            endTime: newBlock.endTime,
            description: newBlock.description, // Added description
            isAvailable: newBlock.isAvailable
        }

        const updatedSchedule = {
            ...schedule,
            [day]: [...(schedule[day] || []), block].sort((a, b) => a.startTime.localeCompare(b.startTime))
        }

        setSchedule(updatedSchedule)

        // Save to localStorage
        localStorage.setItem('doctorSchedule', JSON.stringify(updatedSchedule))

        // Save to Backend Auto-save
        saveSchedule(updatedSchedule)

        // Reset description after adding
        setNewBlock(prev => ({ ...prev, description: '' }))

        toast.success('Time block added!')
    }

    const removeTimeBlock = (day, blockId) => {
        const updatedSchedule = {
            ...schedule,
            [day]: schedule[day].filter(b => b.id !== blockId)
        }

        setSchedule(updatedSchedule)
        localStorage.setItem('doctorSchedule', JSON.stringify(updatedSchedule))
        saveSchedule(updatedSchedule)

        toast.success('Time block removed!')
    }

    const formatTime = (time) => {
        const [hours, minutes] = time.split(':')
        const hour = parseInt(hours)
        const ampm = hour >= 12 ? 'PM' : 'AM'
        const hour12 = hour % 12 || 12
        return `${hour12}:${minutes} ${ampm}`
    }

    if (loading) {
        return (
            <div className='fixed inset-0 flex items-center justify-center bg-gray-900'>
                <div className='text-white text-xl'>Loading...</div>
            </div>
        )
    }

    return (
        <div className='fixed inset-0 flex flex-col overflow-hidden' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
            <div className='absolute inset-0 bg-black/60 pointer-events-none'></div>

            {/* Header */}
            <div className='relative z-10 flex items-center justify-between px-8 py-4 bg-white/10 backdrop-blur-sm'>
                <div className='flex items-center gap-4'>
                    <HealthEaseLogo size="medium" />
                    <h1 className='text-2xl font-bold text-white'>Doctor Dashboard</h1>
                </div>
                <div className='flex items-center gap-4'>
                    <span className='text-white/80'>Dr. {profile.name}</span>
                    <button onClick={handleLogout} className='px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600'>
                        Logout
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className='relative z-10 flex gap-2 px-8 pt-4'>
                {['profile', 'schedule', 'appointments'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-3 rounded-t-lg font-medium transition-all ${activeTab === tab
                            ? 'bg-white/25 backdrop-blur-md text-white border-t border-x border-white/20'
                            : 'bg-white/5 text-gray-300 hover:bg-white/10'
                            }`}
                    >
                        {tab === 'profile' && '👤 Profile'}
                        {tab === 'schedule' && '📅 Schedule'}
                        {tab === 'appointments' && '📋 Appointments'}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className='relative z-10 flex-1 mx-8 mb-8 bg-white/25 backdrop-blur-md rounded-b-lg rounded-tr-lg overflow-auto border border-white/20 shadow-lg text-white'>

                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <form onSubmit={handleProfileUpdate} className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Profile Information</h2>

                        {/* Profile Image Upload */}
                        <div className='mb-8 flex flex-col items-center'>
                            <div className='relative mb-4'>
                                <img
                                    src={imagePreview || profile.image || 'https://via.placeholder.com/150'}
                                    alt='Profile'
                                    className='w-32 h-32 rounded-full object-cover border-4 border-white/20'
                                />
                                <label
                                    htmlFor='imageUpload'
                                    className='absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full cursor-pointer hover:bg-primary/80 transition-all'
                                    title='Upload new image'
                                >
                                    <svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
                                        <path d='M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z' />
                                    </svg>
                                </label>
                                <input
                                    id='imageUpload'
                                    type='file'
                                    accept='image/*'
                                    onChange={handleImageChange}
                                    className='hidden'
                                />
                            </div>
                            <p className='text-gray-300 text-sm'>Click the edit icon to upload a new profile picture</p>
                        </div>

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
                                    className='w-full p-3 border rounded-lg bg-white/5 border-white/10 text-gray-400 cursor-not-allowed'
                                    title="Email cannot be changed"
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Specialization</label>
                                <select
                                    value={profile.speciality}
                                    onChange={(e) => setProfile({ ...profile, speciality: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary [&>option]:text-black'
                                >
                                    <option value="General physician">General physician</option>
                                    <option value="Gynecologist">Gynecologist</option>
                                    <option value="Dermatologist">Dermatologist</option>
                                    <option value="Pediatricians">Pediatricians</option>
                                    <option value="Neurologist">Neurologist</option>
                                    <option value="Gastroenterologist">Gastroenterologist</option>
                                </select>
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Degree</label>
                                <input
                                    type='text'
                                    value={profile.degree}
                                    onChange={(e) => setProfile({ ...profile, degree: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Consultation Fee (₹)</label>
                                <input
                                    type='number'
                                    value={profile.fees}
                                    onChange={(e) => setProfile({ ...profile, fees: parseInt(e.target.value) })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                />
                            </div>
                            <div>
                                <label className='block text-gray-200 font-medium mb-2'>Experience</label>
                                <input
                                    type='text'
                                    value={profile.experience}
                                    onChange={(e) => setProfile({ ...profile, experience: e.target.value })}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                />
                            </div>
                            <div className='md:col-span-2'>
                                <label className='block text-gray-200 font-medium mb-2'>About</label>
                                <textarea
                                    value={profile.about}
                                    onChange={(e) => setProfile({ ...profile, about: e.target.value })}
                                    rows={4}
                                    className='w-full p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                    placeholder='Write about yourself...'
                                />
                            </div>
                            <div className='md:col-span-2'>
                                <label className='flex items-center gap-3'>
                                    <input
                                        type='checkbox'
                                        checked={profile.available}
                                        onChange={(e) => setProfile({ ...profile, available: e.target.checked })}
                                        className='w-5 h-5 accent-primary'
                                    />
                                    <span className='text-gray-200 font-medium'>Available for appointments</span>
                                </label>
                            </div>
                        </div>

                        <button type='submit' className='mt-6 px-8 py-3 bg-primary text-white rounded-lg hover:opacity-90'>
                            Save Changes
                        </button>
                    </form>
                )}

                {/* Schedule Tab */}
                {activeTab === 'schedule' && (
                    <div className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Weekly Schedule</h2>

                        {/* Add new block */}
                        <div className='bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-lg mb-8'>
                            <h3 className='font-semibold mb-4 text-white'>Add Available Time Slot</h3>
                            <div className='flex flex-wrap gap-4 items-end'>
                                <div>
                                    <label className='block text-sm font-medium mb-1 text-gray-200'>Day</label>
                                    <select
                                        value={newBlock.day}
                                        onChange={(e) => setNewBlock({ ...newBlock, day: parseInt(e.target.value) })}
                                        className='p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary [&>option]:text-black'
                                    >
                                        {dayNames.map((day, i) => (
                                            <option key={i} value={i}>{day}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className='block text-sm font-medium mb-1 text-gray-200'>Start Time</label>
                                    <input
                                        type='time'
                                        value={newBlock.startTime}
                                        onChange={(e) => setNewBlock({ ...newBlock, startTime: e.target.value })}
                                        className='p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                    />
                                </div>
                                <div>
                                    <label className='block text-sm font-medium mb-1 text-gray-200'>End Time</label>
                                    <input
                                        type='time'
                                        value={newBlock.endTime}
                                        onChange={(e) => setNewBlock({ ...newBlock, endTime: e.target.value })}
                                        className='p-3 border rounded-lg bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary'
                                    />
                                </div>
                                <div>
                                    <label className='block text-sm font-medium mb-1 text-gray-200'>Description</label>
                                    <input
                                        type='text'
                                        value={newBlock.description}
                                        onChange={(e) => setNewBlock({ ...newBlock, description: e.target.value })}
                                        className='p-3 border rounded-lg w-full min-w-[200px] bg-white/10 border-white/20 text-white focus:outline-none focus:border-primary placeholder:text-gray-400'
                                        placeholder='e.g. Surgery, OPD, Lunch Break'
                                    />
                                </div>
                                <button
                                    onClick={addTimeBlock}
                                    className='px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600'
                                >
                                    + Add Slot
                                </button>
                            </div>
                        </div>

                        {/* Weekly view */}
                        <div className='grid grid-cols-1 md:grid-cols-7 gap-4'>
                            {dayNames.map((dayName, dayIndex) => (
                                <div key={dayIndex} className='border border-white/20 rounded-lg overflow-hidden bg-white/5'>
                                    <div className='bg-white/10 p-3 font-semibold text-center text-gray-200 border-b border-white/10'>
                                        {dayName}
                                    </div>
                                    <div className='p-3 min-h-[200px]'>
                                        {(schedule[dayIndex] || []).length === 0 ? (
                                            <p className='text-gray-500 text-sm text-center'>No slots</p>
                                        ) : (
                                            <div className='space-y-2'>
                                                {schedule[dayIndex].map(block => (
                                                    <div
                                                        key={block.id}
                                                        className={`p-2 rounded text-sm border ${block.isAvailable
                                                            ? 'bg-green-500/20 text-green-200 border-green-500/30'
                                                            : 'bg-red-500/20 text-red-200 border-red-500/30'
                                                            }`}
                                                    >
                                                        <div className='flex justify-between items-start'>
                                                            <div>
                                                                <div className='font-medium'>
                                                                    {formatTime(block.startTime)}
                                                                </div>
                                                                <div className='text-xs'>
                                                                    to {formatTime(block.endTime)}
                                                                </div>
                                                                {block.description && (
                                                                    <div className='text-xs mt-1 font-medium italic opacity-80'>
                                                                        {block.description}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={() => removeTimeBlock(dayIndex, block.id)}
                                                                className='text-red-500 hover:text-red-700'
                                                            >
                                                                ✕
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Appointments Tab */}
                {activeTab === 'appointments' && (
                    <div className='p-8'>
                        <h2 className='text-2xl font-bold mb-6 text-white'>Patient Appointments</h2>

                        {appointments.length === 0 ? (
                            <div className='text-center py-12 text-gray-400'>
                                <p className='text-xl'>No appointments yet</p>
                                <p className='mt-2'>When patients book appointments, they'll appear here</p>
                            </div>
                        ) : (
                            <div className='space-y-4'>
                                {sortedAppointments.map((apt, index) => {
                                    const status = getAppointmentStatus(apt)
                                    return (
                                        <div key={index} className='flex items-center justify-between p-4 border border-white/20 rounded-lg hover:bg-white/5 bg-white/5'>
                                            <div className='flex items-center gap-4'>
                                                <img
                                                    src={apt.userData?.image || 'https://via.placeholder.com/50'}
                                                    alt=''
                                                    className='w-12 h-12 rounded-full'
                                                />
                                                <div>
                                                    <p className='font-medium text-white'>{apt.userData?.name || 'Patient'}</p>
                                                    <p className='text-sm text-gray-300'>
                                                        {apt.slotDate} at {apt.slotTime}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className='flex items-center gap-4'>
                                                <span className={`px-3 py-1 rounded-full text-sm ${status === 'cancelled' ? 'bg-red-500/20 text-red-200 border border-red-500/30' :
                                                    status === 'completed' ? 'bg-green-500/20 text-green-200 border border-green-500/30' :
                                                        'bg-yellow-500/20 text-yellow-200 border border-yellow-500/30'
                                                    }`}>
                                                    {status === 'cancelled' ? 'Cancelled' : status === 'completed' ? 'Completed' : 'Pending'}
                                                </span>
                                                <span className='text-white font-medium'>₹{apt.amount}</span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default DoctorDashboard
