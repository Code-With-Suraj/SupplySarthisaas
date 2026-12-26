import { useState } from 'react';
import { Coffee, Leaf, Milk, Package, ShoppingBag, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ProductThumbnailProps {
  src?: string | null;
  alt: string;
  categoryName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  previewable?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProductThumbnailProps['size']>, string> = {
  xs: 'w-8 h-8 rounded-lg',
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-11 h-11 rounded-lg',
  lg: 'w-14 h-14 rounded-xl',
};

const ICON_SIZES: Record<NonNullable<ProductThumbnailProps['size']>, string> = {
  xs: 'w-4 h-4',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

function getCategoryStyle(categoryName?: string) {
  const name = (categoryName ?? '').toLowerCase();
  if (name.includes('dairy') || name.includes('milk') || name.includes('paneer') || name.includes('cheese')) {
    return { Icon: Milk, bg: 'bg-[#EFF8FF]', text: 'text-[#175CD3]' };
  }
  if (name.includes('veg') || name.includes('fruit') || name.includes('fresh') || name.includes('produce')) {
    return { Icon: Leaf, bg: 'bg-[#ECFDF3]', text: 'text-[#167A45]' };
  }
  if (name.includes('bev') || name.includes('drink') || name.includes('juice') || name.includes('tea') || name.includes('coffee')) {
    return { Icon: Coffee, bg: 'bg-[#FFFAEB]', text: 'text-[#B54708]' };
  }
  if (name.includes('groc') || name.includes('staple') || name.includes('grain') || name.includes('spice')) {
    return { Icon: ShoppingBag, bg: 'bg-[#F4F3FF]', text: 'text-[#5925DC]' };
  }
  return { Icon: Package, bg: 'bg-[#F2F4F7]', text: 'text-[#475467]' };
}

export function ProductThumbnail({
  src,
  alt,
  categoryName,
  size = 'sm',
  previewable = false,
  className,
}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const hasValidImage = Boolean(src && src.trim().length > 0 && !failed);
  const { Icon, bg, text } = getCategoryStyle(categoryName);

  const handleOpenPreview = (e: React.MouseEvent) => {
    if (!previewable || !hasValidImage) return;
    e.stopPropagation();
    setPreviewOpen(true);
  };

  const thumb = hasValidImage ? (
    <img
      src={src!}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      onClick={handleOpenPreview}
      className={cn(
        'object-cover border border-[#E4E7EC] bg-[#F9FAFB] shrink-0',
        SIZE_CLASSES[size],
        previewable && 'cursor-zoom-in hover:border-[#167A45]/50 transition-colors',
        className
      )}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center border border-[#E4E7EC] shrink-0',
        SIZE_CLASSES[size],
        bg,
        text,
        className
      )}
    >
      <Icon className={ICON_SIZES[size]} />
    </span>
  );

  return (
    <>
      {thumb}
      {previewOpen && hasValidImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#101828]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Image preview: ${alt}`}
          onClick={(e) => {
            e.stopPropagation();
            setPreviewOpen(false);
          }}
        >
          <div
            className="relative max-w-sm w-full rounded-2xl bg-white p-3 border border-[#E4E7EC] shadow-xl space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="text-sm font-semibold text-[#101828] truncate">{alt}</p>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
                className="p-1 rounded-lg text-[#475467] hover:bg-[#F2F4F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={src!}
              alt={alt}
              className="w-full max-h-[60vh] object-contain rounded-xl bg-[#F7F9FB] border border-[#E4E7EC]"
            />
          </div>
        </div>
      )}
    </>
  );
}
