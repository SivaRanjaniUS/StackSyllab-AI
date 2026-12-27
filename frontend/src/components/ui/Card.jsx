import './Card.css';

function Card({
  children,
  className = '',
  ...props
}) {
  return (
    <div
      {...props}
      className={`ui-card ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;