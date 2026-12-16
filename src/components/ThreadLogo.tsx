const SPOKE_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function ThreadLogo({
  className = "h-6 w-6",
  variant = "mark",
}: {
  className?: string;
  variant?: "mark" | "tile";
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      className={className}
      aria-hidden="true"
    >
      {variant === "tile" && (
        <rect width="400" height="400" rx="88" fill="#e9f3fc" />
      )}
      <g
        fill={variant === "tile" ? "#247bc7" : "currentColor"}
        transform="translate(200, 200)"
      >
        <path
          fillRule="evenodd"
          d="M 0,-70 A 70,70 0 1,0 0,70 A 70,70 0 1,0 0,-70 Z M 0,-36 A 36,36 0 1,1 0,36 A 36,36 0 1,1 0,-36 Z"
        />
        {SPOKE_ANGLES.map((angle) => (
          <rect
            key={angle}
            x="-17"
            y="-158"
            width="34"
            height="100"
            rx="2"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
    </svg>
  );
}
