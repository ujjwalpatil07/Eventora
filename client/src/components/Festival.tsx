// A scalable festival poster shared by the welcome and discovery screens.
export function Festival() {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg className="festival" viewBox="0 0 720 510" aria-hidden="true">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fffac2" />
          <stop offset="1" stopColor="#ff9962" />
        </linearGradient>
        <pattern
          id="windows"
          width="13"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <rect x="2" y="3" width="5" height="8" fill="#ffb884" />
        </pattern>
      </defs>
      <circle cx="255" cy="317" r="145" fill="url(#sun)" />
      {[163, 190, 225].map((r) => (
        <circle
          key={r}
          cx="255"
          cy="317"
          r={r}
          stroke="#ffdfcb"
          fill="none"
          opacity=".27"
        />
      ))}
      <path
        fill="#a75bb3"
        d="M0 368L94 311 124 322 175 301 209 324 256 313 360 356 641 278 720 309V510H0Z"
      />
      {Array.from({ length: 38 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" + i * 20 + " " + (367 - ((i * 71) % 54)) + ")"
          }
        >
          <rect width={17 + (i % 12)} height="120" fill="#63378b" />
          <rect
            width="14"
            height="50"
            fill="url(#windows)"
            opacity={(i % 3) / 3}
          />
        </g>
      ))}
      <g transform="translate(526 253)" stroke="#351e68" fill="none">
        <path d="M-58 161L0 0 58 161" strokeWidth="10" />
        {[112, 124, 139].map((r) => (
          <circle key={r} r={r} strokeWidth="3" />
        ))}
        <circle
          r="120"
          stroke="#ffca8f"
          strokeDasharray="3 7"
          strokeWidth="4"
        />
        {rays.map((angle) => (
          <g key={angle} transform={"rotate(" + angle + ")"}>
            <path d="M0 0V-139L29-108" strokeWidth="2" />
            <g transform={"translate(0 -139) rotate(" + -angle + ")"}>
              <rect x="-10" width="20" height="17" rx="6" fill="#321e64" />
              <path d="M-6 6H6" stroke="#ffcf94" strokeWidth="5" />
            </g>
          </g>
        ))}
        <circle r="21" fill="#301857" />
        <circle r="12" fill="#fcbc77" />
      </g>
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={
            "translate(" + (66 + i * 148) + " " + (308 + (i % 2) * 24) + ")"
          }
        >
          <path d="M0 -40V8" stroke="#301850" strokeWidth="4" />
          <path d="M0 -40L37 -31 0 -22Z" fill="#f74b81" />
          <path d="M-100 85Q-30 48 0 0Q30 48 100 85V180H-100Z" fill="#361e70" />
          <path d="M-60 85L0 0 60 85H32L0 0 -32 85Z" fill="#ff8d96" />
          <path
            d="M-75 88H75"
            stroke="#ffcd7b"
            strokeWidth="6"
            strokeDasharray="5 7"
          />
        </g>
      ))}
      <path
        d="M-30 8Q165 230 370 56Q540 159 760 -20"
        fill="none"
        stroke="#2d195a"
        strokeWidth="4"
      />
      <path
        d="M-30 16Q165 238 370 64Q540 167 760 -12"
        fill="none"
        stroke="#fff1a4"
        strokeLinecap="round"
        strokeWidth="9"
        strokeDasharray="1 30"
      />
      {[0, 1].map((row) => (
        <g fill={row ? "#160e39" : "#271555"} key={row}>
          {Array.from({ length: 36 }, (_, i) => (
            <g
              key={i}
              transform={
                "translate(" +
                i * 21 +
                " " +
                (413 + row * 38 + ((i * 73) % 35)) +
                ")"
              }
            >
              <circle r={10 + row * 5} />
              <path d="M-24 80V28Q-23 9 0 9T24 28V80Z" />
              {i % 4 === row && (
                <path d="M0 25L-32 -8 -42 -50 -36 -53 -20 -14 6 5 27 -16 41 -61 48 -58 39 -7 13 29Z" />
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
