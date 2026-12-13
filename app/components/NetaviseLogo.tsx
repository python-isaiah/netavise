import React from 'react';



interface NetaviseLogoProps extends React.SVGProps<SVGSVGElement> {

  className?: string;

  size?: number | string;

  variant?: 'full' | 'icon';

}



export const NetaviseLogo: React.FC<NetaviseLogoProps> = ({

  className = '',

  size = 32,

  variant = 'full',

  ...props

}) => {

  return (

    <div className={`inline-flex items-center gap-3.5 select-none group ${className}`}>

      {/* Premium Logo Mark */}

      <div className="relative flex items-center justify-center">

        {/* Subtle Ambient Glow Effect on Hover */}

        <div className="absolute -inset-0.5 bg-gradient-to-tr from-blue-500/35 to-indigo-500/35 rounded-xl blur-sm opacity-0 group-hover:opacity-100 transition duration-500" />



        <svg

          width={size}

          height={size}

          viewBox="0 0 40 40"

          fill="none"

          xmlns="http://www.w3.org/2000/svg"

          className="relative rounded-xl shadow-sm"

          {...props}

        >

          <defs>

            {/* Deep Rich Dark Base Gradient */}

            <linearGradient id="netavise-bg" x1="0%" y1="0%" x2="100%" y2="100%">

              <stop offset="0%" stopColor="#0F172A" /> {/* Slate 900 */}

              <stop offset="100%" stopColor="#020617" /> {/* Slate 950 */}

            </linearGradient>



            {/* Electric Indigo-Cyan Stroke Gradient */}

            <linearGradient id="netavise-stroke" x1="0%" y1="0%" x2="100%" y2="100%">

              <stop offset="0%" stopColor="#60A5FA" /> {/* Blue 400 */}

              <stop offset="50%" stopColor="#818CF8" /> {/* Indigo 400 */}

              <stop offset="100%" stopColor="#C084FC" /> {/* Purple 400 */}

            </linearGradient>



            {/* Drop Shadow for Depth */}

            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">

              <feGaussianBlur stdDeviation="0.75" result="blur" />

              <feComposite in="SourceGraphic" in2="blur" operator="over" />

            </filter>

          </defs>



          {/* Dark Glass Container with Border Specular Highlight */}

          <rect

            x="0.5"

            y="0.5"

            width="39"

            height="39"

            rx="11.5"

            fill="url(#netavise-bg)"

            stroke="rgba(255, 255, 255, 0.1)"

            strokeWidth="1"

          />



          {/* Abstract Premium 'N' Vector Mark */}

          <path

            d="M12.5 27.5V12.5L27.5 27.5V12.5"

            stroke="url(#netavise-stroke)"

            strokeWidth="3.2"

            strokeLinecap="round"

            strokeLinejoin="round"

            filter="url(#glow)"

          />



          {/* Precise Tech Nodes / Accent Points */}

          <circle cx="27.5" cy="12.5" r="2" fill="#FFFFFF" fillOpacity="0.9" />

          <circle cx="12.5" cy="27.5" r="2" fill="#60A5FA" />

        </svg>

      </div>



      {/* Typography (Always White) */}

      {variant === 'full' && (

        <span className="font-semibold text-xl tracking-tight text-white">

          Netavise

        </span>

      )}

    </div>

  );

};



export default NetaviseLogo; 

