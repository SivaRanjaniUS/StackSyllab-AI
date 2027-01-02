
import './BrandLogo.css';

function BrandLogo({
  showText = true,
  compact = false,
}) {
  return (
    <div
      className={`brand-logo${compact ? ' brand-logo--compact' : ''}`}
    >
      <svg
        className="brand-symbol"
        viewBox="0 0 64 64"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 24 L29 12 L50 24 L29 36 Z" />
          <path d="M8 34 L29 46 L50 34" />
          <path d="M8 44 L29 56 L50 44" />
        </g>

        <path
          className="brand-sparkle"
          d="M53 3 Q53 13 63 13 Q53 13 53 23
             Q53 13 43 13 Q53 13 53 3"
        />
      </svg>

      {showText && (
        <span className="brand-name">
          StackSyllab <span>AI</span>
        </span>
      )}
    </div>
  );
}

export default BrandLogo;
