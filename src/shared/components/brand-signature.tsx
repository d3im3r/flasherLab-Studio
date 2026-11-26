"use client";

import Image from "next/image";

interface BrandSignatureProps {
  className?: string;
}

export function BrandSignature({ className = "h-7 w-24 object-contain" }: BrandSignatureProps) {
  return (
    <div className="flex items-center">
      <Image
        src="/brand/d3im3r/horizontal-light.svg"
        alt="d3im3r"
        width={96}
        height={28}
        unoptimized
        className={`${className} dark:hidden`}
      />
      <Image
        src="/brand/d3im3r/horizontal-dark.svg"
        alt="d3im3r"
        width={96}
        height={28}
        unoptimized
        className={`${className} hidden dark:block`}
      />
    </div>
  );
}
