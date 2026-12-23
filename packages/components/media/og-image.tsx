import { ImageResponse } from "next/og";

export const ogImageSize = { width: 1200, height: 630 };

interface ProfileOgImageProps {
  name: string;
  subtitle?: string | null;
  photoUrl?: string | null;
}

/** The picture shown when someone shares a link to a researcher's site. */
export function profileOgImage({ name, subtitle, photoUrl }: ProfileOgImageProps) {
  // The renderer can't read WebP or AVIF, so ask Sanity for a JPEG. Keep `rect`, the crop set in Studio.
  const photo = photoUrl && new URL(photoUrl);
  if (photo) {
    photo.searchParams.delete("auto");
    photo.searchParams.set("fm", "jpg");
    photo.searchParams.set("w", "640");
    photo.searchParams.set("h", "640");
    photo.searchParams.set("fit", "crop");
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: 80,
          background: "#ffffff",
          color: "#09090b",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>{name}</div>
          {subtitle && (
            <div style={{ fontSize: 34, lineHeight: 1.3, color: "#52525b", marginTop: 28 }}>
              {subtitle}
            </div>
          )}
        </div>
        {photo && (
          <img
            src={photo.href}
            alt=""
            width={320}
            height={320}
            style={{ borderRadius: 160, marginLeft: 60 }}
          />
        )}
      </div>
    ),
    {
      ...ogImageSize,
      // The default is "immutable" for a year, which would keep an old photo after a CMS edit.
      headers: { "cache-control": "public, max-age=0, must-revalidate" },
    },
  );
}
