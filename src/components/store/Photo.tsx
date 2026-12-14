import Image from "next/image";
import clsx from "clsx";

/** Product photo on a warm tile. `fit="contain"` shows the whole studio shot; `cover` fills the tile. */
export function Photo({
  src,
  alt,
  fit = "contain",
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  priority = false,
  className,
  zoom = false,
}: {
  src: string;
  alt: string;
  fit?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  zoom?: boolean;
}) {
  return (
    <div className={clsx("photo-tile", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={clsx(
            fit === "cover" ? "object-cover" : "object-contain p-[2%]",
            zoom && "transition-transform duration-700 ease-out group-hover:scale-[1.045]",
          )}
        />
      ) : null}
    </div>
  );
}
