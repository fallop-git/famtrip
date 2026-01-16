"use client";

import React, { useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Trophy } from 'lucide-react';

interface SpinnerProps {
  options: string[];
  onComplete: (winner: string) => void;
  onClose: () => void;
}

const COLORS = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#1A535C', '#556270', '#C44D58'];

export function Spinner({ options, onComplete, onClose }: SpinnerProps) {
  const [spinning, setSpinning] = useState(false);
  const controls = useAnimation();
  const [winner, setWinner] = useState<string | null>(null);

  const spinWheel = async () => {
    if (spinning) return;
    setSpinning(true);

    // Random rotation between 5 and 10 full spins (1800 - 3600 degrees) plus random segment
    const spins = 5 + Math.random() * 5;
    const rotateAmount = spins * 360;
    
    // Calculate winner index based on rotation
    // The wheel rotates clockwise, so the index at the "top" (pointer) moves counter-clockwise
    // Top is at 270 degrees (or -90) relative to 0 start.
    // Simplifying: The rotation will land on a segment. 
    // Segment size
    const segmentAngle = 360 / options.length;
    
    // We want to land on a random option, so let's pre-calculate the winner and rotate to it.
    const winnerIndex = Math.floor(Math.random() * options.length);
    const winningOption = options[winnerIndex];
    
    // Calculate target rotation to land this index at the top (0 degrees or 270 visual)
    // If segment 0 is at 0-X degrees.
    // Let's stick to a simpler visual approach: Rotate random amount, find what's at top.
    
    // Real random
    const extraDegrees = Math.random() * 360;
    const totalRotation = rotateAmount + extraDegrees;

    await controls.start({
      rotate: totalRotation,
      transition: {
        duration: 4,
        ease: [0.15, 0.8, 0.25, 1], // Custom cubic-bezier for wheel spin feel
      }
    });

    // Calculate winner
    // Normalize rotation to 0-360
    const finalRotation = totalRotation % 360;
    // The wheel rotated clockwise. The pointer is static at top (0 degrees).
    // Effectively the array shifted backwards by rotation.
    // 0 degrees on wheel = Option 0.
    // After 90 degrees rotation, 270 degrees on wheel is at top. 
    
    // Actually, let's assume 0 deg is top.
    // 360 - finalRotation gives us the angle on the wheel relative to start that is now at top.
    const angleAtTop = (360 - finalRotation) % 360;
    const indexAtTop = Math.floor(angleAtTop / segmentAngle);
    
    const determinedWinner = options[indexAtTop];
    setWinner(determinedWinner);
    
    // Wait a moment for celebration
    setTimeout(() => {
      onComplete(determinedWinner);
    }, 1500);
  };

  const segmentAngle = 360 / options.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl p-8 max-w-md w-full flex flex-col items-center relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>

        <h2 className="text-2xl font-bold mb-6 text-gray-800">
          {winner ? "We have a winner!" : "Spin for a winner!"}
        </h2>

        <div className="relative w-64 h-64 mb-8">
          {/* Pointer */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-4 h-8">
             <div className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[16px] border-t-red-600 filter drop-shadow-md"></div>
          </div>

          {/* Wheel */}
          <motion.div
            className="w-full h-full rounded-full overflow-hidden border-4 border-white shadow-lg relative"
            animate={controls}
            style={{ originX: 0.5, originY: 0.5 }}
          >
            {options.map((option, index) => (
              <div
                key={index}
                className="absolute w-full h-full top-0 left-0"
                style={{
                  transform: `rotate(${index * segmentAngle}deg)`,
                  transformOrigin: '50% 50%',
                  clipPath: options.length > 2 
                    ? `polygon(50% 50%, 50% 0, ${50 + 50 * Math.tan(Math.PI / options.length)}% 0)` // Approximation for slice
                    : undefined // special svg handling needed for proper slices, using simple conic for now
                }}
              >
                {/* Visual Slice Background using Conic Gradient for perfect slices */}
              </div>
            ))}
            
            {/* SVG implementation is better for slices */}
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              {options.map((option, index) => {
                 // Calculate path for slice
                 const startAngle = (index * 360) / options.length;
                 const endAngle = ((index + 1) * 360) / options.length;
                 
                 // Convert to radians (subtract 90 deg to start top)
                 const startRad = (startAngle * Math.PI) / 180;
                 const endRad = (endAngle * Math.PI) / 180;
                 
                 const x1 = 50 + 50 * Math.cos(startRad);
                 const y1 = 50 + 50 * Math.sin(startRad);
                 const x2 = 50 + 50 * Math.cos(endRad);
                 const y2 = 50 + 50 * Math.sin(endRad);
                 
                 const largeArcFlag = segmentAngle > 180 ? 1 : 0;
                 
                 const path = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

                 return (
                   <g key={index}>
                    <path 
                      d={path} 
                      fill={COLORS[index % COLORS.length]} 
                      stroke="white" 
                      strokeWidth="0.5"
                    />
                    {/* Text Label */}
                    <text
                       x="50"
                       y="50"
                       fill="white"
                       fontSize="4"
                       fontWeight="bold"
                       textAnchor="middle"
                       alignmentBaseline="middle"
                       transform={`rotate(${startAngle + segmentAngle / 2}, 50, 50) translate(0, -35)`}
                    >
                      {option.length > 10 ? option.substring(0, 8) + '...' : option}
                    </text>
                   </g>
                 );
              })}
            </svg>
          </motion.div>
        
          {/* Inner Circle styling */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center z-10 border-2 border-gray-200">
            <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
          </div>
        </div>

        {winner ? (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center"
          >
            <div className="flex items-center justify-center gap-2 text-xl text-teal-600 font-bold mb-4">
               <Trophy className="w-6 h-6" /> {winner}
            </div>
            <button
               onClick={onClose}
               className="bg-teal-500 text-white px-6 py-2 rounded-full font-medium hover:bg-teal-600 transition-colors"
            >
              Accept Winner
            </button>
          </motion.div>
        ) : (
          <button
            onClick={spinWheel}
            disabled={spinning}
            className="w-full py-3 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-lg font-bold shadow-lg transform active:scale-95 transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {spinning ? 'Spinning...' : 'SPIN THE WHEEL'}
          </button>
        )}
      </div>
    </div>
  );
}
