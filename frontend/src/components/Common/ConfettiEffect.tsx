import React, { useEffect, useRef } from 'react';

interface ConfettiEffectProps {
  active: boolean;
  onComplete?: () => void;
}

export const ConfettiEffect: React.FC<ConfettiEffectProps> = ({ active, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Make canvas full screen
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Golden luxury particle colors
    const colors = [
      'rgba(212, 175, 55, 0.95)',  // Metallic Gold
      'rgba(255, 215, 0, 0.9)',    // Bright Gold
      'rgba(243, 229, 171, 0.85)', // Champagne Gold
      'rgba(192, 192, 192, 0.9)',   // Silver Sparkle
      'rgba(250, 240, 230, 0.8)',   // Pearl White
    ];

    interface Particle {
      x: number;
      y: number;
      size: number;
      color: string;
      speedX: number;
      speedY: number;
      rotation: number;
      rotationSpeed: number;
      opacity: number;
      fadeSpeed: number;
    }

    const particles: Particle[] = [];
    const particleCount = 120;

    // Spawn near the click or center-ish top
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 50,
        size: Math.random() * 5 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: (Math.random() - 0.5) * 4,
        speedY: Math.random() * 3 + 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.1,
        opacity: 1,
        fadeSpeed: Math.random() * 0.01 + 0.005,
      });
    }

    let animationId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let activeParticles = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (p.opacity > 0) {
          activeParticles++;

          // Update physics
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(p.y / 30) * 0.5; // Wind drift
          p.rotation += p.rotationSpeed;

          // Fade out as they fall
          if (p.y > canvas.height * 0.6) {
            p.opacity -= p.fadeSpeed;
          }

          if (p.opacity < 0) p.opacity = 0;

          // Draw custom shaped metallic flakes
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.opacity;

          // Drawing star/diamond shapes for luxurious sparkle
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.6, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.6, 0);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }
      }

      if (activeParticles > 0) {
        animationId = requestAnimationFrame(animate);
      } else {
        if (onComplete) onComplete();
      }
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50 w-full h-full"
    />
  );
};
