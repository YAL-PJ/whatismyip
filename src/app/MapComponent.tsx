"use client";

interface MapProps {
  lat: number;
  lng: number;
}

export default function MapComponent({ lat, lng }: MapProps) {
  // Use Google Maps Embed API with a simple iframe
  // This approach doesn't require an API key for basic map viewing
  const googleMapsUrl = `https://maps.google.com/maps?q=${lat},${lng}&z=13&output=embed`;

  return (
    <div style={{ height: '300px', width: '100%', borderRadius: '12px', overflow: 'hidden', marginTop: '1rem', background: '#e5e3df' }}>
      <iframe
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={googleMapsUrl}
        title="Google Maps Location"
      ></iframe>
    </div>
  );
}
