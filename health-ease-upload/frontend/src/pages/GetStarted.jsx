import React from 'react'
import { useNavigate } from 'react-router-dom'
import bgImage from '../assets/bg_image.jpg'

const GetStarted = () => {
    const navigate = useNavigate()

    return (
        <div className='fixed inset-0 flex flex-col overflow-hidden' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
            {/* Dark overlay for text readability */}
            <div className='absolute inset-0 bg-black/50'></div>

            {/* --------- Content --------- */}
            <div className='relative z-10 flex-1 flex flex-col items-center justify-center gap-8 py-10 text-center px-6'>
                <p className='text-3xl md:text-4xl lg:text-5xl text-white font-semibold leading-tight'>
                    Welcome to Health Ease
                </p>
                <p className='text-white text-lg font-light max-w-md'>
                    Please select how you would like to continue
                </p>

                <div className='flex flex-col sm:flex-row gap-6 mt-6'>
                    <button
                        onClick={() => navigate('/login?type=patient')}
                        className='bg-white px-12 py-6 rounded-2xl text-gray-800 font-semibold text-xl hover:scale-105 transition-all duration-300 shadow-lg min-w-[250px]'
                    >
                        <span className='text-4xl mb-2 block'>🏥</span>
                        Are you a Patient?
                    </button>

                    <button
                        onClick={() => navigate('/login?type=doctor')}
                        className='bg-white px-12 py-6 rounded-2xl text-gray-800 font-semibold text-xl hover:scale-105 transition-all duration-300 shadow-lg min-w-[250px]'
                    >
                        <span className='text-4xl mb-2 block'>👨‍⚕️</span>
                        Are you a Doctor?
                    </button>
                </div>

                <button
                    onClick={() => navigate('/')}
                    className='mt-8 text-white/80 hover:text-white underline'
                >
                    ← Back to Home
                </button>
            </div>
        </div>
    )
}

export default GetStarted
