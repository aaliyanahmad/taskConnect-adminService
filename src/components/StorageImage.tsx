import { Loader2, ImageOff } from "lucide-react";
import { useSignedUrl } from "@/hooks/useSignedUrl";
import { cn } from "@/lib/utils";

interface StorageImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export function StorageImage({ src, alt, className, onClick }: StorageImageProps) {
  const signedUrl = useSignedUrl(src);

  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-muted/50 text-muted-foreground", className)}>
        <ImageOff className="h-6 w-6 opacity-40" />
      </div>
    );
  }

  if (!signedUrl) {
    return (
      <div className={cn("flex items-center justify-center bg-muted/50", className)}>
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <img
      src={signedUrl}
      alt={alt}
      className={className}
      onClick={onClick}
    />
  );
}
