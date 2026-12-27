"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

const SIDE = 256;

/** Cuts the middle square out of a picture and makes it small enough to live in the profile itself. The original never leaves the device. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, SIDE, SIDE);
  pen.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function Photo({ name, src, className = "h-20 w-20" }: { name: string; src?: string | null; className?: string }) {
  // A picture that no longer loads gives way to the initial instead of a broken image.
  const [broken, setBroken] = useState<string | null>(null);
  // eslint-disable-next-line @next/next/no-img-element -- already the right size, and part of the profile rather than a file
  if (src && src !== broken) return <img src={src} alt="" className={`shrink-0 rounded-full object-cover shadow-lg ${className}`} onError={() => setBroken(src)} />;
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-raised text-2xl font-semibold text-muted ${className}`}>{name.charAt(0).toUpperCase()}</span>;
}

export function PhotoPicker({ name, value, onChange }: { name: string; value?: string; onChange: (photo?: string) => void }) {
  const t = useTranslations("profile");
  const id = useId();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Photo name={name} src={value} />
      <div>
        <p className="field-label">{t("photo")}</p>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className="btn has-focus-visible:outline-3 has-focus-visible:outline-primary">{t("photo-choose")}
            <input id={id} type="file" accept="image/*" className="sr-only" onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try { onChange(await shrink(file)); setFailed(false); } catch { setFailed(true); }
            }} />
          </label>
          {value && <button type="button" className="btn btn-quiet" onClick={() => onChange(undefined)}>{t("photo-remove")}</button>}
        </div>
        <p className="hint mt-1.5" role={failed ? "alert" : undefined}>{failed ? t("photo-failed") : t("photo-hint")}</p>
      </div>
    </>
  );
}
