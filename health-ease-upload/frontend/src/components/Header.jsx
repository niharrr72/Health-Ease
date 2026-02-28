import React from 'react'
import { assets } from '../assets/assets'
import { NavLink, useNavigate } from 'react-router-dom'
import bgImage from '../assets/bg_image.jpg'
import HealthEaseLogo from './HealthEaseLogo'

const Header = () => {
    const navigate = useNavigate()

    return (
        <div className='fixed inset-0 flex flex-col overflow-hidden' style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
            {/* Dark overlay for text readability */}
            <div className='absolute inset-0 bg-black/50'></div>

            {/* --------- Integrated Navbar --------- */}
            <div className='relative z-10 flex items-center justify-between px-6 md:px-10 lg:px-20 py-4'>
                {/* Logo */}
                <div className="cursor-pointer" onClick={() => navigate('/')}>
                    <HealthEaseLogo size="large" />
                </div>

                {/* Nav Links */}
                <ul className='hidden md:flex items-center gap-8 font-medium text-white'>
                    <li><NavLink to='/' className={({ isActive }) => `hover:opacity-80 ${isActive ? 'border-b-2 border-white pb-1' : ''}`}>HOME</NavLink></li>
                    <li><NavLink to='/doctors' className={({ isActive }) => `hover:opacity-80 ${isActive ? 'border-b-2 border-white pb-1' : ''}`}>ALL DOCTORS</NavLink></li>
                    <li><NavLink to='/about' className={({ isActive }) => `hover:opacity-80 ${isActive ? 'border-b-2 border-white pb-1' : ''}`}>ABOUT</NavLink></li>
                    <li><NavLink to='/contact' className={({ isActive }) => `hover:opacity-80 ${isActive ? 'border-b-2 border-white pb-1' : ''}`}>CONTACT</NavLink></li>
                </ul>

                {/* Empty div for spacing */}
                <div className='w-28'></div>
            </div>

            {/* --------- Header Content --------- */}
            <div className='relative z-10 flex-1 flex flex-col items-center justify-center gap-6 py-10 text-center px-6'>
                <p className='text-3xl md:text-4xl lg:text-5xl text-white font-semibold leading-tight md:leading-tight lg:leading-tight'>
                    Book Appointment <br />  With Trusted Doctors
                </p>
                <div className='flex flex-col items-center gap-3 text-white text-sm font-light'>
                    <img className='w-28' src={assets.group_profiles} alt="" />
                    <p>Simply browse through our extensive list of trusted doctors, <br className='hidden sm:block' /> schedule your appointment hassle-free.</p>
                </div>
                <button
                    onClick={() => navigate('/get-started')}
                    className='flex items-center gap-2 bg-white px-10 py-4 rounded-full text-gray-800 font-medium text-lg hover:scale-105 transition-all duration-300 shadow-lg'
                >
                    Get Started <img className='w-4' src={assets.arrow_icon} alt="" />
                </button>
            </div>
        </div>
    )
}

export default Header