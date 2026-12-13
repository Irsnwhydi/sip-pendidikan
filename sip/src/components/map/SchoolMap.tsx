"use client";

import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";
import L from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import { PONTIANAK_BOUNDS, PONTIANAK_CENTER } from "@/lib/constants";
import type { School } from "@/types";
import { JENJANG_MARKER } from "./constants";

function iconFor(school: School, active: boolean): L.DivIcon {
  const m = JENJANG_MARKER[school.jenjang];
  const size = active ? 34 : 28;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${m.color};color:#fff;font:700 13px sans-serif;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.5)${active ? ";outline:3px solid #F59E0B" : ""}">${m.letter}</div>`,
  });
}

const bounds: L.LatLngBoundsExpression = [
  [PONTIANAK_BOUNDS.latMin - 0.03, PONTIANAK_BOUNDS.lngMin - 0.03],
  [PONTIANAK_BOUNDS.latMax + 0.03, PONTIANAK_BOUNDS.lngMax + 0.03],
];

export default function SchoolMap({ schools, selectedId, onSelect, height = 520, zoom = 13, center }: {
  schools: School[]; selectedId?: string | null; onSelect?: (s: School) => void; height?: number; zoom?: number; center?: [number, number];
}) {
  const markers = useMemo(() => schools.filter((s) => s.lat !== null && s.lng !== null).map((s) => ({ s, icon: iconFor(s, s.id === selectedId) })), [schools, selectedId]);
  return (
    <div style={{ height }} className="relative overflow-hidden rounded-lg border" role="region" aria-label="Peta persebaran sekolah">
      <MapContainer center={center ?? PONTIANAK_CENTER} zoom={zoom} minZoom={11} maxBounds={bounds} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MarkerClusterGroup chunkedLoading>
          {markers.map(({ s, icon }) => (
            <Marker key={s.id} position={[s.lat as number, s.lng as number]} icon={icon} eventHandlers={{ click: () => onSelect?.(s) }}>
              <Popup>
                <strong>{s.nama}</strong><br />
                {s.jenjang} · {s.status}<br />
                {s.kecamatan}<br />
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
