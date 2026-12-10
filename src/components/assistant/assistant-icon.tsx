import React from 'react';

interface AssistantIconProps {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

const AssistantIcon: React.FC<AssistantIconProps> = ({
  size = '1em',
  className,
  style
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    style={{ display: 'block', flexShrink: 0, ...style }}
  >
    <path d="M13 4.75H8A5 5 0 0 0 3 9.75V13a5 5 0 0 0 4 4.9v3.35L11.5 18H16a5 5 0 0 0 5-5v-1.5" />
    <path d="M8.25 10.25v2.5M14.75 10.25v2.5" strokeWidth="2" />
    <path
      d="M18.5 2.5c.35 2.25 1.25 3.15 3.5 3.5-2.25.35-3.15 1.25-3.5 3.5-.35-2.25-1.25-3.15-3.5-3.5 2.25-.35 3.15-1.25 3.5-3.5Z"
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export default AssistantIcon;
