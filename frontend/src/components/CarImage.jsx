import { useEffect, useState } from 'react';

// Shows the car's photo when `src` is set and loads. If there is no photo yet, or the
// file is missing, it shows the drawn placeholder instead, so the page never has a broken image.
export default function CarImage({ src, color = '#3fd6c6', label = 'Car', large = false }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <div className={`car-photo${large ? ' car-photo-lg' : ''}`}>
        <img src={src} alt={label} loading="lazy" onError={() => setFailed(true)} />
      </div>
    );
  }

  return (
    <div
      className={`car-image${large ? ' car-image-lg' : ''}`}
      style={{ '--car-color': color }}
      role="img"
      aria-label={label}
    >
      <svg viewBox="0 0 300 140" className="car-svg" aria-hidden="true">
        <path className="car-body" d="M20 100 Q18 84 36 80 L78 70 L112 42 Q120 36 136 36 L196 36 Q208 36 218 46 L246 72 L270 78 Q284 82 282 98 L276 102 L24 102 Z" />
        <path className="car-glass" d="M108 70 L124 46 L150 46 L150 70 Z" />
        <path className="car-glass" d="M156 70 L156 46 L192 46 L214 70 Z" />
        <circle className="car-wheel" cx="78" cy="104" r="16" />
        <circle className="car-wheel" cx="230" cy="104" r="16" />
        <circle className="car-hub" cx="78" cy="104" r="5" />
        <circle className="car-hub" cx="230" cy="104" r="5" />
      </svg>
    </div>
  );
}
