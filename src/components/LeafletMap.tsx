"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapPinItem {
  id: string;
  label: string;
  lat: number;
  lng: number;
  kind: "destination" | "activity";
  subtitle?: string;
  budget?: number;
  order?: number;
}

interface LeafletMapProps {
  pins: MapPinItem[];
  draftPin: { lat: number; lng: number; label?: string } | null;
  focusTarget: { lat: number; lng: number; zoom?: number; key: number } | null;
  showRoute: boolean;
  onPickLocation: (lat: number, lng: number) => void;
  onSelectPin: (id: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createPinIcon(color: string, text: string, isDraft = false): L.DivIcon {
  const safeText = escapeHtml(text);
  const ring = isDraft
    ? `<circle cx="18" cy="18" r="15" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="3 3" />`
    : "";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" aria-hidden="true">
      ${ring}
      <path d="M18 4C11.37 4 6 9.37 6 16c0 8.5 12 22 12 22s12-13.5 12-22c0-6.63-5.37-12-12-12z" fill="${color}" stroke="#ffffff" stroke-width="2.2"/>
      <text x="18" y="19.5" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700" font-family="system-ui, sans-serif">${safeText}</text>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
}

const DEFAULT_CENTER: [number, number] = [-2.5, 118.0]; // Indonesia overview
const DEFAULT_ZOOM = 5;

export function LeafletMap({
  pins,
  draftPin,
  focusTarget,
  showRoute,
  onPickLocation,
  onSelectPin,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const pickCallbackRef = useRef(onPickLocation);
  const selectCallbackRef = useRef(onSelectPin);

  useEffect(() => {
    pickCallbackRef.current = onPickLocation;
  }, [onPickLocation]);

  useEffect(() => {
    selectCallbackRef.current = onSelectPin;
  }, [onSelectPin]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const layers = L.layerGroup().addTo(map);
    map.on("click", (e: L.LeafletMouseEvent) => {
      pickCallbackRef.current(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    });

    mapRef.current = map;
    layersRef.current = layers;

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Render markers and optional route line
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    layers.clearLayers();

    const destCoords: [number, number][] = [];

    pins.forEach((pin, idx) => {
      const isDest = pin.kind === "destination";
      const color = isDest ? "#1D4ED8" : "#BE185D";
      const badge = isDest ? String(pin.order ?? idx + 1) : "J";

      if (isDest) {
        destCoords.push([pin.lat, pin.lng]);
      }

      const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${pin.lat},${pin.lng}`
      )}`;

      const subtitleHtml = pin.subtitle
        ? `<div style="font-size:12px;color:#4a5568;margin-top:2px;">${escapeHtml(
            pin.subtitle
          )}</div>`
        : "";
      const budgetHtml =
        typeof pin.budget === "number" && pin.budget > 0
          ? `<div style="font-size:12px;font-weight:600;color:#be185d;margin-top:4px;">Estimasi: Rp ${pin.budget.toLocaleString(
              "id-ID"
            )}</div>`
          : "";

      const popupHtml = `
        <div style="min-width:170px;font-family:system-ui,sans-serif;line-height:1.4;">
          <div style="font-weight:700;font-size:13px;color:#161b2e;">${escapeHtml(
            pin.label
          )}</div>
          ${subtitleHtml}
          ${budgetHtml}
          <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;font-size:12px;font-weight:600;color:#1d4ed8;text-decoration:underline;">
            Buka rute di Google Maps
          </a>
        </div>
      `;

      const marker = L.marker([pin.lat, pin.lng], {
        icon: createPinIcon(color, badge),
        title: pin.label,
      });
      marker.bindPopup(popupHtml);
      marker.on("click", () => selectCallbackRef.current(pin.id));
      marker.addTo(layers);
    });

    if (showRoute && destCoords.length >= 2) {
      L.polyline(destCoords, {
        color: "#1D4ED8",
        weight: 3,
        opacity: 0.75,
        dashArray: "7 7",
      }).addTo(layers);
    }

    if (draftPin) {
      const draftMarker = L.marker([draftPin.lat, draftPin.lng], {
        icon: createPinIcon("#DB2777", "+", true),
        title: draftPin.label || "Titik baru dipilih",
      });
      draftMarker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;font-size:12px;"><strong>${escapeHtml(
          draftPin.label || "Titik lokasi baru"
        )}</strong><br/>${draftPin.lat.toFixed(5)}, ${draftPin.lng.toFixed(5)}</div>`
      );
      draftMarker.addTo(layers);
    }
  }, [pins, draftPin, showRoute]);

  // Pan to focused target when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.setView([focusTarget.lat, focusTarget.lng], focusTarget.zoom ?? 14, {
      animate: !prefersReduced,
    });
  }, [focusTarget]);

  // Fit bounds once when pins load and no manual focus was requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focusTarget || draftPin || pins.length === 0) return;
    if (pins.length === 1) {
      map.setView([pins[0].lat, pins[0].lng], 13, { animate: false });
      return;
    }
    const bounds = L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: false });
  }, [pins, focusTarget, draftPin]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Peta interaktif lokasi liburan"
      className="h-[380px] sm:h-[480px] lg:h-[calc(100vh-14rem)] min-h-[380px] w-full rounded-2xl overflow-hidden border border-border z-0"
    />
  );
}
