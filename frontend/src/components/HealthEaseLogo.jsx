import React from 'react'

// SVG Caduceus (Staff of Hermes) - accurate design with wings and intertwined snakes
const CaduceusSVG = ({ className }) => (
    <svg
        viewBox="0 0 80 120"
        className={className}
        fill="currentColor"
    >
        {/* Left Wing - layered feathers */}
        <path d="M38 18 Q25 12 15 15 Q8 18 5 25 Q8 28 15 26 Q22 24 30 22 Q35 21 38 22"
            fill="currentColor" opacity="0.9" />
        <path d="M36 22 Q22 18 12 22 Q6 26 4 32 Q8 34 14 31 Q22 28 32 26 Q35 25 38 26"
            fill="currentColor" opacity="0.7" />
        <path d="M35 26 Q20 24 10 30 Q5 35 4 40 Q9 40 16 36 Q24 32 34 30"
            fill="currentColor" opacity="0.5" />

        {/* Right Wing - layered feathers */}
        <path d="M42 18 Q55 12 65 15 Q72 18 75 25 Q72 28 65 26 Q58 24 50 22 Q45 21 42 22"
            fill="currentColor" opacity="0.9" />
        <path d="M44 22 Q58 18 68 22 Q74 26 76 32 Q72 34 66 31 Q58 28 48 26 Q45 25 42 26"
            fill="currentColor" opacity="0.7" />
        <path d="M45 26 Q60 24 70 30 Q75 35 76 40 Q71 40 64 36 Q56 32 46 30"
            fill="currentColor" opacity="0.5" />

        {/* Central Staff/Rod */}
        <rect x="37" y="20" width="6" height="95" rx="3" fill="currentColor" />

        {/* Top ornament - winged ball design */}
        <circle cx="40" cy="14" r="7" fill="currentColor" />
        <circle cx="40" cy="7" r="4" fill="currentColor" />

        {/* Left Snake - gracefully winding around staff */}
        <path d="M40 26 
                 C28 32, 26 42, 32 50
                 C38 58, 40 58, 40 58
                 C28 64, 26 74, 32 82
                 C38 90, 40 90, 40 90
                 C28 96, 28 106, 35 112"
            fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />

        {/* Right Snake - gracefully winding around staff (mirror) */}
        <path d="M40 26 
                 C52 32, 54 42, 48 50
                 C42 58, 40 58, 40 58
                 C52 64, 54 74, 48 82
                 C42 90, 40 90, 40 90
                 C52 96, 52 106, 45 112"
            fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />

        {/* Snake heads - facing outward with detail */}
        <ellipse cx="26" cy="28" rx="6" ry="4.5" fill="currentColor" transform="rotate(-15, 26, 28)" />
        <circle cx="23" cy="27" r="1.2" fill="white" opacity="0.9" />

        <ellipse cx="54" cy="28" rx="6" ry="4.5" fill="currentColor" transform="rotate(15, 54, 28)" />
        <circle cx="57" cy="27" r="1.2" fill="white" opacity="0.9" />
    </svg>
)

const HealthEaseLogo = ({ size = 'medium', className = '' }) => {
    // Size mappings (approximately 1cm = 38px on standard displays)
    const sizes = {
        small: { container: 'h-16', text: 'text-lg', icon: 'w-12 h-16' },       // ~42px
        medium: { container: 'h-24', text: 'text-xl', icon: 'w-16 h-22' },      // ~63px (~1.7cm)
        large: { container: 'h-32', text: 'text-2xl', icon: 'w-22 h-30' },      // ~84px (~2.2cm)
        xlarge: { container: 'h-40', text: 'text-3xl', icon: 'w-28 h-36' }      // ~105px (~2.8cm)
    }

    const s = sizes[size] || sizes.medium

    return (
        <div className={`flex items-center gap-3 ${s.container} ${className}`}>
            {/* Caduceus Icon */}
            <CaduceusSVG className={`${s.icon} text-cyan-400`} />

            {/* Text */}
            <span className={`${s.text} font-bold text-white tracking-wide`}
                style={{ fontFamily: "'Segoe UI', 'Roboto', 'Arial', sans-serif" }}>
                Health Ease
            </span>
        </div>
    )
}

export default HealthEaseLogo
