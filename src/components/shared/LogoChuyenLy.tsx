interface LogoChuyenLyProps {
  size?: number;
  className?: string;
}

export default function LogoChuyenLy({ size = 32, className = '' }: LogoChuyenLyProps) {
  return (
    <img
      src="/logo_chuyen_ly.png"
      alt="CL 93-96"
      width={size}
      height={size}
      className={className}
      style={{
        mixBlendMode: 'multiply',
        background: 'transparent',
      }}
    />
  );
}