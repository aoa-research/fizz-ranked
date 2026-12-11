import { memo } from "react";
import { publicUrl } from "../../assets/publicUrl";

const FLAME_SRC = publicUrl("/fx/meter-flame-mid.gif");

export const MeterFire = memo(function MeterFire() {
  return (
    <div className="fnb-meter-fire" aria-hidden data-meter-fire>
      <img
        className="fnb-meter-fire-img"
        src={FLAME_SRC}
        alt=""
        decoding="async"
        draggable={false}
      />
    </div>
  );
});

export const FIZZ_COLORS = ["#ff4a28", "#ff9a2e", "#2a2a2a", "#555"] as const;