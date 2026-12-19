export function BrandLogo({
  size = 32,
  showText = true,
  dark = false,
}: {
  size?: number;
  showText?: boolean;
  dark?: boolean;
}) {
  if (!showText) {
    return (
      <div
        className="inline-flex items-center justify-center overflow-hidden rounded-lg select-none"
        style={{ width: size, height: size }}
        aria-label="SupplySarthi"
      >
        <img
          src="/supplysarthi-logo.png"
          alt="SupplySarthi"
          className="h-full max-w-none w-auto object-cover object-left"
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center select-none ${
        dark ? 'rounded-lg bg-white px-2.5 py-1 shadow-sm' : ''
      }`}
    >
      <img
        src="/supplysarthi-logo.png"
        alt="SupplySarthi"
        className="w-auto object-contain"
        style={{ height: size }}
      />
    </div>
  );
}
