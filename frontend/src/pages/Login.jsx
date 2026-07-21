import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate, useSearchParams } from 'react-router-dom'
import bgImage from '../assets/bg_image.jpg'

const Login = () => {
  const { backendUrl, token, setToken } = useContext(AppContext)
  const [state, setState] = useState('Sign Up')
  const [searchParams] = useSearchParams()
  const userType = searchParams.get('type') || 'patient'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [speciality, setSpeciality] = useState('General physician')

  const navigate = useNavigate()

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      // Determine the correct API endpoint based on user type
      const apiBase = userType === 'doctor' ? '/api/doctor' : '/api/user'

      if (state === 'Sign Up') {
        const payload = { name, email, password }
        if (userType === 'doctor') payload.speciality = speciality
        const { data } = await axios.post(backendUrl + apiBase + '/register', payload)

        if (data.success) {
          localStorage.setItem('token', data.token)
          localStorage.setItem('userType', userType)
          setToken(data.token)
          toast.success('Account created successfully!')
        } else {
          toast.error(data.message)
        }
      } else {
        const { data } = await axios.post(backendUrl + apiBase + '/login', { email, password })

        if (data.success) {
          localStorage.setItem('token', data.token)
          localStorage.setItem('userType', userType)
          setToken(data.token)
          toast.success('Login successful!')
        } else {
          toast.error(data.message)
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }

  useEffect(() => {
    // Only redirect if user has a token AND is not trying to access as different type
    const savedUserType = localStorage.getItem('userType')
    if (token && savedUserType === userType) {
      // Redirect to appropriate dashboard
      if (savedUserType === 'doctor') {
        navigate('/doctor-dashboard', { replace: true })
      } else {
        navigate('/patient-dashboard', { replace: true })
      }
    }
  }, [token, userType])

  return (
    <div className='fixed inset-0 flex items-center justify-center overflow-hidden' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      {/* Dark overlay */}
      <div className='absolute inset-0 bg-black/50'></div>

      <form onSubmit={onSubmitHandler} className='relative z-10 w-full max-w-md mx-4'>
        <div className='flex flex-col gap-4 p-8 rounded-2xl bg-white/95 backdrop-blur-md shadow-2xl'>
          <div className='text-center mb-2'>
            <p className='text-2xl font-semibold text-gray-800'>
              {state === 'Sign Up' ? 'Create Account' : 'Welcome Back'}
            </p>
            <p className='text-gray-500 text-sm mt-1'>
              {userType === 'doctor' ? '👨‍⚕️ Doctor Portal' : '🏥 Patient Portal'}
            </p>
          </div>

          {state === 'Sign Up' && (
            <div className='w-full'>
              <p className='text-gray-600 font-medium mb-1'>Full Name</p>
              <input
                onChange={(e) => setName(e.target.value)}
                value={name}
                className='border border-gray-300 rounded-lg w-full p-3 focus:outline-none focus:ring-2 focus:ring-primary'
                type="text"
                placeholder="Enter your full name"
                required
              />
            </div>
          )}

          {state === 'Sign Up' && userType === 'doctor' && (
            <div className='w-full'>
              <p className='text-gray-600 font-medium mb-1'>Speciality</p>
              <select
                onChange={(e) => setSpeciality(e.target.value)}
                value={speciality}
                className='border border-gray-300 rounded-lg w-full p-3 focus:outline-none focus:ring-2 focus:ring-primary bg-white'
                required
              >
                <option value="General physician">General physician</option>
                <option value="Gynecologist">Gynecologist</option>
                <option value="Dermatologist">Dermatologist</option>
                <option value="Pediatricians">Pediatricians</option>
                <option value="Neurologist">Neurologist</option>
                <option value="Gastroenterologist">Gastroenterologist</option>
              </select>
            </div>
          )}

          <div className='w-full'>
            <p className='text-gray-600 font-medium mb-1'>Email</p>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              className='border border-gray-300 rounded-lg w-full p-3 focus:outline-none focus:ring-2 focus:ring-primary'
              type="email"
              placeholder="Enter your email"
              required
            />
          </div>

          <div className='w-full'>
            <p className='text-gray-600 font-medium mb-1'>Password</p>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              className='border border-gray-300 rounded-lg w-full p-3 focus:outline-none focus:ring-2 focus:ring-primary'
              type="password"
              placeholder="Enter your password"
              required
            />
          </div>

          <button
            type='submit'
            className='bg-primary text-white w-full py-3 rounded-lg font-medium text-base mt-2 hover:opacity-90 transition-all'
          >
            {state === 'Sign Up' ? 'Create Account' : 'Login'}
          </button>

          <p className='text-center text-gray-600'>
            {state === 'Sign Up' ? (
              <>Already have an account? <span onClick={() => setState('Login')} className='text-primary font-medium cursor-pointer hover:underline'>Login here</span></>
            ) : (
              <>Create a new account? <span onClick={() => setState('Sign Up')} className='text-primary font-medium cursor-pointer hover:underline'>Sign up here</span></>
            )}
          </p>

          <button
            type='button'
            onClick={() => navigate('/get-started')}
            className='text-gray-500 hover:text-gray-700 text-sm mt-2'
          >
            ← Back to selection
          </button>
        </div>
      </form>
    </div>
  )
}

export default Login