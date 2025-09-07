import { AlertTriangle } from "lucide-react";

const Banner = () => {
  return (
    <div className="bg-red-500/90 text-white py-2 px-4 text-center relative z-50 animate-[slide-in-right_0.6s_ease-out,fade-in_0.6s_ease-out] hover:bg-red-600/90 transition-colors duration-300">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2">
        <AlertTriangle className="h-4 w-4" />
        <span className="text-sm font-medium">
          Plateforme en cours de construction
        </span>
      </div>
    </div>
  );
};

export default Banner;