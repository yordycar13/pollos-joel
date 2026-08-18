import { useEffect, useRef } from "react";
import QRCode from "qrcode";

// QR real y escaneable (librería `qrcode`). Se usa para:
//  - QR de pago (lo escanea el cliente con su app bancaria)
//  - QR comprobante post-validación (resumen del pedido para reclamos)
export default function OrderQR({ value, size = 176, label, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let alive = true;
    if (!canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      value,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#26160e", light: "#fffcf3" },
      },
      (err) => {
        if (err && alive) console.error("QR no generado:", err);
      }
    );
    return () => {
      alive = false;
    };
  }, [value, size]);

  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <canvas
        ref={canvasRef}
        className="rounded-lg border-2 border-line shadow-[0_6px_0_rgba(127,29,29,0.12)]"
        role="img"
        aria-label={label || "Código QR"}
      />
      {label && (
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
          {label}
        </p>
      )}
    </div>
  );
}
