"use client";

import { useEffect, useState } from "react";
import MapComponent from './MapComponent';

interface IPData {
  ip: string;
  city: string;
  region: string;
  country_name: string;
  org: string;
  asn: string;
  latitude: number;
  longitude: number;
  error?: boolean;
}

export default function ClientIPInfo({ serverPublicIp }: { serverPublicIp: string | null }) {
  const [ipData, setIpData] = useState<IPData | null>(null);
  const [privateIp, setPrivateIp] = useState<string>("Detecting...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Fetch public IP details
    async function fetchIPDetails() {
      try {
        // If we didn't get a server IP, we rely entirely on the client fetch
        const url = serverPublicIp && serverPublicIp !== "::1" && serverPublicIp !== "127.0.0.1" 
           ? `https://ipapi.co/${serverPublicIp}/json/` 
           : "https://ipapi.co/json/";
        
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to fetch IP data");
        const data = await res.json();
        if (data.error) throw new Error(data.reason);
        setIpData(data);
      } catch (err) {
        console.error("Error fetching IP details:", err);
        setIpData({ ip: serverPublicIp || "Unknown", city: "Unknown", region: "Unknown", country_name: "Unknown", org: "Unknown", asn: "Unknown", latitude: 0, longitude: 0, error: true });
      } finally {
        setLoading(false);
      }
    }

    fetchIPDetails();

    // 2. WebRTC hack for private IP
    async function getPrivateIP() {
      try {
        const RTCPeerConnection = window.RTCPeerConnection || (window as any).webkitRTCPeerConnection || (window as any).mozRTCPeerConnection;
        if (!RTCPeerConnection) {
          setPrivateIp("WebRTC not supported by browser");
          return;
        }

        const rtc = new RTCPeerConnection({ iceServers: [] });
        // Create a dummy data channel to trigger ICE candidate gathering
        rtc.createDataChannel("");
        
        let foundIP = false;

        rtc.onicecandidate = (evt) => {
          if (evt.candidate && evt.candidate.candidate) {
            const ipRegex = /([0-9]{1,3}(\.[0-9]{1,3}){3}|[a-f0-9]{1,4}(:[a-f0-9]{1,4}){7})/;
            const match = evt.candidate.candidate.match(ipRegex);
            if (match && match[1]) {
              const ip = match[1];
              // Exclude the public IP and zero networks
              if (ip !== serverPublicIp && ip !== "0.0.0.0" && ip !== "::1" && ip !== "127.0.0.1") {
                setPrivateIp(ip);
                foundIP = true;
                rtc.close();
              }
            } else if (evt.candidate.candidate.includes('.local')) {
               // Sometimes modern browsers return an mDNS address like xxxx-xxxx.local
               const mdnsMatch = evt.candidate.candidate.match(/([a-zA-Z0-9-]+\.local)/);
               if (mdnsMatch && mdnsMatch[1]) {
                   setPrivateIp(`${mdnsMatch[1]} (mDNS - Hidden by Browser)`);
                   foundIP = true;
                   rtc.close();
               }
            }
          }
        };
        
        // Timeout in case it hangs or browser strictly hides everything silently
        setTimeout(() => {
            if (!foundIP && rtc.iceConnectionState !== "closed") {
                setPrivateIp(prev => prev === "Detecting..." ? "Hidden by Browser Privacy Settings" : prev);
                try { rtc.close(); } catch(e){}
            }
        }, 3000);

        const offer = await rtc.createOffer();
        await rtc.setLocalDescription(offer);
      } catch (e) {
        console.error("WebRTC Error:", e);
        setPrivateIp("Error identifying local IP");
      }
    }

    getPrivateIP();
  }, [serverPublicIp]);
  const trackEvent = (action: string, category: string, label: string) => {
    if (typeof window !== "undefined" && typeof (window as any).gtag === "function") {
      (window as any).gtag("event", action, {
        event_category: category,
        event_label: label,
      });
    }
  };

  const handleCopyPublic = () => {
    navigator.clipboard.writeText(displayIp);
    trackEvent("copy_ip", "User Action", "Copied Public IP");
  };

  const handleCopyPrivate = () => {
    if (!privateIp.includes('Hidden') && !privateIp.includes('Detecting') && !privateIp.includes('Error')) {
      navigator.clipboard.writeText(privateIp);
      trackEvent("copy_ip", "User Action", "Copied Private IP");
    }
  };
  const displayIp = ipData?.ip || serverPublicIp || "Unknown";
  const hasLocation = ipData && ipData.latitude && ipData.longitude;

  return (
    <div className="ip-container">
      <div className="ip-card primary">
        <h2>Your Public IP Address</h2>
        <div className="ip-highlight" onClick={handleCopyPublic} style={{ cursor: 'pointer' }} title="Click to copy">
          {displayIp}
        </div>
        
        <div className="details-grid">
          <div className="detail-item">
            <span className="label">Location</span>
            <span className="value">
              {loading ? <span className="skeleton"></span> : `${ipData?.city}, ${ipData?.region}, ${ipData?.country_name}`}
            </span>
          </div>
          <div className="detail-item">
            <span className="label">ISP / Organization</span>
            <span className="value">
              {loading ? <span className="skeleton"></span> : ipData?.org}
            </span>
          </div>
          <div className="detail-item">
            <span className="label">ASN</span>
            <span className="value">
              {loading ? <span className="skeleton"></span> : ipData?.asn}
            </span>
          </div>
        </div>

        {/* Map Container */}
        <div className="map-wrapper">
          {hasLocation && !loading ? (
             <MapComponent lat={ipData.latitude} lng={ipData.longitude} />
          ) : (
             loading && <div className="skeleton map-skeleton"></div>
          )}
        </div>

      </div>

      <div className="ip-card secondary">
        <h2>Your Private IP Address</h2>
        <p className="privacy-note">Only visible to your local network device.</p>
        
        {privateIp.includes('.local') ? (
          <div className="mdns-container">
            <div className="ip-highlight small" style={{ marginBottom: '1rem', fontSize: '1.8rem' }}>
              {privateIp.split(' ')[0]}
            </div>
            <div className="privacy-alert">
              <strong>Hidden by Browser Privacy 🔒</strong>
              <p>Modern browsers mask your true local IP (e.g. 192.168.x.x) with an mDNS address to prevent tracking.</p>
              <p>To reveal your real private IP in Chrome/Edge, go to:<br/>
              <code style={{background: 'rgba(255,255,255,0.1)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', display: 'inline-block', marginTop: '0.5rem'}}>chrome://flags/#enable-webrtc-hide-local-ips-with-mdns</code><br/>
              and set it to <strong>Disabled</strong>.</p>
            </div>
          </div>
        ) : (
          <div className="ip-highlight small" onClick={handleCopyPrivate} style={{ cursor: (!privateIp.includes('Error') && !privateIp.includes('Detecting')) ? 'pointer' : 'default' }} title={(!privateIp.includes('Error') && !privateIp.includes('Detecting')) ? "Click to copy" : ""}>
             {privateIp}
          </div>
        )}
      </div>
    </div>
  );
}
