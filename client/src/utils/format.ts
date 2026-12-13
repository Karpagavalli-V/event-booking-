export function formatDateTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatInr(amount: number): string {
  if (amount === 0) {
    return 'Free';
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatVenueWithCity(venue: string, city?: string): string {
  const cleanVenue = venue.trim();
  const cleanCity = city?.trim();
  if (!cleanCity) {
    return cleanVenue;
  }
  if (cleanVenue.toLowerCase().includes(cleanCity.toLowerCase())) {
    return cleanVenue;
  }
  return `${cleanVenue}, ${cleanCity}`;
}
