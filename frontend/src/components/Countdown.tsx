import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { tokens } from '@/styles/tokens';

export default function Countdown() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const targetDate = new Date(tokens.event.date).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        clearInterval(interval);
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const TimeBox = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 bg-paper-dark/50 rounded flex items-center justify-center border border-paper-deep">
        <span className="font-serif text-navy font-bold text-lg">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="font-stamp text-ink-muted text-[10px] uppercase mt-1">{label}</span>
    </div>
  );

  return (
    <div className="flex items-center gap-2">
      <Clock className="w-4 h-4 text-red" />
      <div className="flex items-center gap-1">
        <TimeBox value={timeLeft.days} label="Ngày" />
        <span className="text-navy">:</span>
        <TimeBox value={timeLeft.hours} label="Giờ" />
        <span className="text-navy">:</span>
        <TimeBox value={timeLeft.minutes} label="Phút" />
        <span className="text-navy">:</span>
        <TimeBox value={timeLeft.seconds} label="Giây" />
      </div>
    </div>
  );
}