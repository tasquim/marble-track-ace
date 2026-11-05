/** Google Maps search accepts a full address without requiring coordinates or an API key. */
export function googleMapsAddressLink(address: string | null | undefined): string | null {
  const destination = address?.trim();
  if (!destination) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
}