import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import type { StoreProduct } from "@/data/products";
import { Button } from "@/components/ui/button";

export function ProductGallery({ product }: { product: StoreProduct }) {
  const [viewportRef, api] = useEmblaCarousel({ loop: false });
  const [selected, setSelected] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const images = product.gallery?.length ? product.gallery : product.image ? [product.image] : [];
  const count = images.length + (product.video ? 1 : 0);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      setSelected(api.selectedScrollSnap());
      if (api.selectedScrollSnap() !== 0) videoRef.current?.pause();
    };
    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => { api.off("select", onSelect); api.off("reInit", onSelect); };
  }, [api]);

  return <section aria-label="Galeria do produto" className="min-w-0 self-start">
    <div ref={viewportRef} className="overflow-hidden rounded-lg bg-muted">
      <div className="flex touch-pan-y">
        {product.video && <div className="min-w-0 shrink-0 basis-full" role="group" aria-label="Vídeo demonstrativo">
          <video ref={videoRef} src={product.video} poster={product.image} controls playsInline preload="metadata" aria-label={`Vídeo de ${product.name}`} className="h-[480px] max-h-[65vh] w-full object-contain"/>
        </div>}
        {images.map((image, index) => <div key={image} className="min-w-0 shrink-0 basis-full" role="group" aria-label={`Imagem ${index + 1}`}>
          <img src={image} alt={`${product.name} — imagem ${index + 1}`} width={1080} height={1080} fetchPriority={!product.video && index === 0 ? "high" : "low"} className="h-[480px] max-h-[65vh] w-full object-contain"/>
        </div>)}
      </div>
    </div>
    <div className="mt-3 flex items-center justify-between gap-3">
      <Button variant="outline" size="icon" aria-label="Mídia anterior" disabled={selected === 0} onClick={() => api?.scrollPrev()}><ChevronLeft size={18}/></Button>
      <p className="text-center text-xs text-muted-foreground" aria-live="polite">{selected + 1} de {count} · Arraste para o lado</p>
      <Button variant="outline" size="icon" aria-label="Próxima mídia" disabled={selected === count - 1} onClick={() => api?.scrollNext()}><ChevronRight size={18}/></Button>
    </div>
  </section>;
}