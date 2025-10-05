import React from "react";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

interface BrandLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

const BrandLogo: React.FC<BrandLogoProps> = ({ size = 32, className, alt = "Logo Easy-Volaille" }) => {
  return (
    <img
      src={logo}
      alt={alt}
      width={size}
      height={size}
      loading="eager"
      className={cn("block object-contain", className)}
      onError={(e) => {
        // Fallback to placeholder if the asset fails to load
        const img = e.currentTarget as HTMLImageElement;
        img.src = "/placeholder.svg";
      }}
    />
  );
};

export default BrandLogo;
