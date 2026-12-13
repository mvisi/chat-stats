"use client";
import { useId, useState } from "react";

const ink = "#18192e";
export function Chorus({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const [beat, bounce] = useState(0);
  const art = (
    <svg
      aria-hidden="true"
      viewBox="0 0 560 450"
      fill="none"
      stroke={ink}
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id={id}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(25)"
        >
          <circle cx="2" cy="2" r="1.2" fill={ink} stroke="none" />
        </pattern>
      </defs>
      <g stroke="currentColor" strokeWidth="2.5">
        <path
          strokeDasharray="6 9"
          d="M51 259C-26 120 231 67 357 92S596 237 487 313S175 439 65 335Z"
        />
        <path
          d="M60 85l-9-16m28 8 1-21M44 99l-21-9M502 284l22-12m-15 29 27 2"
          strokeWidth="5"
        />
      </g>
      {[
        [161, 46, 1],
        [505, 187, 0.9],
        [229, 395, 0.65],
        [26, 229, 0.55],
        [370, 44, 0.45],
        [480, 370, 0.6],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path
            className="glint"
            fill="#ffcb38"
            d="M0-28Q4-3 22 0Q4 4 0 28Q-4 4-22 0Q-4-3 0-28Z"
          />
        </g>
      ))}
      <g key={beat} className="chorus-pop">
        <g transform="translate(416 110) rotate(14)">
          <g className="floaty">
            <path
              fill={ink}
              transform="translate(2 6)"
              d="M-90 0a90 68 0 1 1 153 49l8 38-45-22Q-86 82-90 0Z"
            />
            <path
              fill="#ff99bd"
              d="M-90 0a90 68 0 1 1 153 49l8 38-45-22Q-86 82-90 0Z"
            />
            <path
              stroke="none"
              fill={`url(#${id})`}
              d="M-80 25Q-32 92 85 12Q82 31 60 49L68 82 25 63Q-53 74-80 25"
            />
            <path
              fill="#ff4937"
              d="M0 33C-85-12-23-54 0-20C23-54 85-12 0 33Z"
            />
          </g>
        </g>
        <g transform="translate(239 184) rotate(-11)">
          <g className="floaty">
            {[true, false].map((shadow) => (
              <path
                key={String(shadow)}
                transform={shadow ? "translate(2 9)" : ""}
                fill={shadow ? ink : "#5265ff"}
                d="M-157-20Q-157-112-55-112H53Q157-112 157-17V12Q157 102 65 102H-14L-94 152L-79 100Q-157 90-157 13Z"
              />
            ))}
            <path
              stroke="none"
              fill={`url(#${id})`}
              d="M-154 5 Q-151 76-60 76H60Q145 76 154-6V12Q154 99 65 99H-15L-90 147L-76 98Q-154 88-154 8"
            />
            <path
              stroke="white"
              opacity=".75"
              strokeWidth="7"
              d="M-132-45q10-32 49-41m16-2h8"
            />
            <g className="eyes" fill="white">
              {[-36, 36].map((x) => (
                <g key={x} transform={`translate(${x} -25)`}>
                  <ellipse rx="36" ry="50" />
                  <ellipse
                    className="pupil"
                    cx="9"
                    cy="6"
                    rx="17"
                    ry="27"
                    fill={ink}
                  />
                  <circle cx="13" cy="-5" r="5" stroke="none" />
                </g>
              ))}
            </g>
            <path
              d="M-41 33Q0 76 45 31m-91 6 10-10m-16 2 6-6m85 2 11 10"
              strokeWidth="6"
            />
            <path stroke="#ffa0bf" strokeWidth="8" d="M-91 18h18m146 0h18" />
          </g>
        </g>
        <g transform="translate(390 311) rotate(10)">
          <g className="floaty">
            {[true, false].map((shadow) => (
              <path
                key={String(shadow)}
                fill={shadow ? ink : "#ffcf43"}
                transform={shadow ? "translate(1 7)" : ""}
                d="M-117 0A117 82 0 1 1 79 61L94 104 33 79A117 82 0 0 1-117 0Z"
              />
            ))}
            <path
              fill={`url(#${id})`}
              stroke="none"
              d="M-108 20Q-38 108 112 15Q99 47 76 60L90 99 33 76Q-70 93-108 20"
            />
            <path d="M-65-32l30 13-30 10m126-23-30 13 30 10" strokeWidth="8" />
            <path fill={ink} d="M-41 8Q0 18 41 8Q34 50 0 50Q-34 50-41 8Z" />
            <path fill="#ff8276" d="M-26 40Q-7 18 24 41Q-2 61-26 40Z" />
          </g>
        </g>
        <g transform="translate(109 350) rotate(-14)">
          <g className="floaty">
            <rect x="-73" y="-36" width="146" height="86" rx="43" fill={ink} />
            <rect
              x="-73"
              y="-42"
              width="146"
              height="86"
              rx="43"
              fill="#b4ee98"
            />
            {[-32, 0, 32].map((x) => (
              <circle
                key={x}
                cx={x}
                r="9"
                fill={ink}
                style={{ animationDelay: (x + 32) * 5 + "ms" }}
              />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
  return compact ? (
    art
  ) : (
    <button
      className="chorus"
      aria-label="Make the chat bubbles bounce"
      onClick={() => bounce(beat + 1)}
    >
      {art}
    </button>
  );
}
