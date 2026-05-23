export default function Card({ children, className = '', style = {}, noHover = false }) {
  return (
    <div
      className={`glass-card ${noHover ? 'no-hover' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
