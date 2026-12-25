import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Animated 5-bar loading spinner placed above loading state text.
 */
export function LoadingBars({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const startId = `spinner_start_${uid}`;
  const endId = `spinner_end_${uid}`;

  return (
    <svg
      fill="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-7 text-signal", className)}
    >
      <rect x="1" y="6" width="2.8" height="12">
        <animate
          id={startId}
          begin={`0;${endId}.end-0.1s`}
          attributeName="y"
          calcMode="spline"
          dur="0.6s"
          values="6;1;6"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
        <animate
          begin={`0;${endId}.end-0.1s`}
          attributeName="height"
          calcMode="spline"
          dur="0.6s"
          values="12;22;12"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
      </rect>
      <rect x="5.8" y="6" width="2.8" height="12">
        <animate
          begin={`${startId}.begin+0.1s`}
          attributeName="y"
          calcMode="spline"
          dur="0.6s"
          values="6;1;6"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
        <animate
          begin={`${startId}.begin+0.1s`}
          attributeName="height"
          calcMode="spline"
          dur="0.6s"
          values="12;22;12"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
      </rect>
      <rect x="10.6" y="6" width="2.8" height="12">
        <animate
          begin={`${startId}.begin+0.2s`}
          attributeName="y"
          calcMode="spline"
          dur="0.6s"
          values="6;1;6"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
        <animate
          begin={`${startId}.begin+0.2s`}
          attributeName="height"
          calcMode="spline"
          dur="0.6s"
          values="12;22;12"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
      </rect>
      <rect x="15.4" y="6" width="2.8" height="12">
        <animate
          begin={`${startId}.begin+0.3s`}
          attributeName="y"
          calcMode="spline"
          dur="0.6s"
          values="6;1;6"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
        <animate
          begin={`${startId}.begin+0.3s`}
          attributeName="height"
          calcMode="spline"
          dur="0.6s"
          values="12;22;12"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
      </rect>
      <rect x="20.2" y="6" width="2.8" height="12">
        <animate
          id={endId}
          begin={`${startId}.begin+0.4s`}
          attributeName="y"
          calcMode="spline"
          dur="0.6s"
          values="6;1;6"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
        <animate
          begin={`${startId}.begin+0.4s`}
          attributeName="height"
          calcMode="spline"
          dur="0.6s"
          values="12;22;12"
          keySplines=".36,.61,.3,.98;.36,.61,.3,.98"
        />
      </rect>
    </svg>
  );
}
