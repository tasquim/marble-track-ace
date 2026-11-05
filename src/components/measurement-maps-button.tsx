import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { googleMapsAddressLink } from "@/lib/google-maps";

export function MeasurementMapsButton({ address }: { address: string | null | undefined }) {
  const href = googleMapsAddressLink(address);
  if (!href) return null;

  return (
    <Button asChild variant="outline" className="h-11 max-w-full text-sm font-bold">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Navigation aria-hidden="true" /> Google Maps
      </a>
    </Button>
  );
}