import type { SVGProps } from "react";

export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="3 2 18 20" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M3 22V11a9 9 0 0 1 18 0v11h-4.5V11a4.5 4.5 0 0 0-9 0v11zM12 9.75a2.25 2.25 0 0 1 1.2 4.15V22h-2.4v-8.1A2.25 2.25 0 0 1 12 9.75z"
        fill="currentColor"
      />
    </svg>
  );
}
