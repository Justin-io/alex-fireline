/// <reference types="google.maps" />
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from "@vis.gl/react-google-maps";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Layers, Loader2, LocateFixed, MapPin, ShieldAlert } from "lucide-react";
import type {
  DatasetVersion,
  GridCoord,
  TickSnapshot,
  Wgs84Bounds,
} from "../core/contracts";
import type { AccessCorridor } from "../core/dispatch";
import type { BaseLayerType, OverlayFlags } from "./FirelineMap2D";
import { api, type NasaSummaryPayload } from "../lib/api";
import {
  boundsCenter,
  getDatasetBounds,
  gridPathToLatLng,
  gridToLatLng,
  latLngToGrid,
} from "../lib/geoProjection";
import { renderFireRasterDataUrl } from "../lib/fireRasterDataUrl";

export type GeoEngine = "google" | "osm";
type GoogleBaseType = "terrain" | "hybrid" | "roadmap";
type OsmBaseType = "satellite" | "terrain" | "topo" | "street" | "dark";

const OSM_TILE_SPECS: Record<
  OsmBaseType,
  { url: string; label: string; attribution: string; maxZoom: number; labelOverlayUrl?: string }
> = {
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    labelOverlayUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    label: "Satellite",
    attribution: "Imagery © Esri, Maxar, Earthstar Geographics · Boundaries © Esri",
    maxZoom: 18,
  },
  terrain: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    label: "Terrain",
    attribution: "Tiles © Esri — Esri, USGS, NOAA, OpenStreetMap contributors",
    maxZoom: 18,
  },
  topo: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    label: "Topo",
    attribution: "© OpenStreetMap contributors · OpenTopoMap (CC-BY-SA)",
    maxZoom: 17,
  },
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    label: "Street",
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19,
  },
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    label: "Dark",
    attribution: "© OpenStreetMap contributors · © CARTO",
    maxZoom: 19,
  },
};

interface RealGeoMapProps {
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  riskLayer: number[];
  baseLayer: BaseLayerType;
  overlays: OverlayFlags;
  selectedCell: GridCoord | null;
  onSelectCell: (coord: GridCoord) => void;
  dark: boolean;
  offlineMode?: boolean;
  corridors?: AccessCorridor[];
  dnbrGrid?: number[];
  heightClass?: string;
  onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
}

interface MarkerPopupState {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? "";

class MapsErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: (reason: string) => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: (reason: string) => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    this.props.onError(err.message || "google_maps_render_error");
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface LiveLocationState {
  lat: number;
  lng: number;
  accuracyM: number;
  headingDeg: number | null;
  speedMps: number | null;
  updatedAt: number;
}

function haversineDistanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compact 2-character tactical badge label derived from a unit's callsign. */
function unitShortCode(callsign: string, unitId: string): string {
  const clean = callsign.replace(/\([^)]*\)/g, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (clean.length >= 2) return clean.slice(0, 2).toUpperCase();
  return unitId.slice(-2).toUpperCase();
}

/** Imperative GroundOverlay + Polylines + domain box rendered inside @vis.gl/react-google-maps <Map>. */
function GoogleVectorAndRasterLayers({
  rasterUrl,
  opacity,
  bounds,
  corridors,
  showCorridors,
  showRoutes,
  unitRoutes,
  selectedCell,
  mapTypeId,
  dark,
  liveLocation,
  panRequest,
}: {
  rasterUrl: string;
  opacity: number;
  bounds: Wgs84Bounds;
  corridors?: AccessCorridor[];
  showCorridors: boolean;
  showRoutes: boolean;
  unitRoutes: Array<{ id: string; path: GridCoord[]; color: string }>;
  selectedCell: GridCoord | null;
  mapTypeId: GoogleBaseType;
  dark: boolean;
  liveLocation: LiveLocationState | null;
  panRequest: { mode: "user" | "grid"; seq: number } | null;
}) {
  const map = useMap();
  const overlayRef = useRef<google.maps.GroundOverlay | null>(null);
  const boundaryRef = useRef<google.maps.Polygon | null>(null);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const selectedBoxRef = useRef<google.maps.Rectangle | null>(null);
  const accCircleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (accCircleRef.current) {
      accCircleRef.current.setMap(null);
      accCircleRef.current = null;
    }
    if (!liveLocation) return;
    accCircleRef.current = new google.maps.Circle({
      map,
      center: { lat: liveLocation.lat, lng: liveLocation.lng },
      radius: Math.max(8, liveLocation.accuracyM),
      strokeColor: "#2563eb",
      strokeOpacity: 0.7,
      strokeWeight: 1.5,
      fillColor: "#3b82f6",
      fillOpacity: 0.14,
      clickable: false,
    });
    return () => {
      accCircleRef.current?.setMap(null);
      accCircleRef.current = null;
    };
  }, [map, liveLocation]);

  useEffect(() => {
    if (!map || !panRequest) return;
    if (panRequest.mode === "user" && liveLocation) {
      map.panTo({ lat: liveLocation.lat, lng: liveLocation.lng });
      if ((map.getZoom() ?? 13) < 14) map.setZoom(15);
    } else if (panRequest.mode === "grid") {
      map.panTo(boundsCenter(bounds));
      map.setZoom(13);
    }
  }, [map, panRequest, liveLocation, bounds]);

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapTypeId);
  }, [map, mapTypeId]);

  useEffect(() => {
    if (!map) return;
    if (boundaryRef.current) {
      boundaryRef.current.setMap(null);
    }
    const poly = new google.maps.Polygon({
      paths: [
        { lat: bounds.north, lng: bounds.west },
        { lat: bounds.north, lng: bounds.east },
        { lat: bounds.south, lng: bounds.east },
        { lat: bounds.south, lng: bounds.west },
      ],
      strokeColor: dark ? "#f4f4f0" : "#0a0b0a",
      strokeOpacity: 0.72,
      strokeWeight: 1.5,
      fillOpacity: 0,
      clickable: false,
      map,
    });
    boundaryRef.current = poly;
    return () => {
      poly.setMap(null);
      boundaryRef.current = null;
    };
  }, [map, dark, bounds]);

  useEffect(() => {
    if (!map || !rasterUrl) return;
    if (overlayRef.current) {
      overlayRef.current.setMap(null);
    }
    const ovBounds = {
      north: bounds.north,
      south: bounds.south,
      east: bounds.east,
      west: bounds.west,
    };
    const ov = new google.maps.GroundOverlay(rasterUrl, ovBounds, {
      opacity,
      clickable: false,
    });
    ov.setMap(map);
    overlayRef.current = ov;
    return () => {
      ov.setMap(null);
      overlayRef.current = null;
    };
  }, [map, rasterUrl, opacity, bounds]);

  useEffect(() => {
    if (!map) return;
    for (const pl of polylinesRef.current) pl.setMap(null);
    polylinesRef.current = [];

    if (showCorridors && corridors?.length) {
      for (const c of corridors) {
        if (!c.route.length) continue;
        const color =
          c.status === "CLEAR"
            ? "#6e946c"
            : c.status === "CAUTION"
              ? "#a68c72"
              : "#ea580c";
        const pl = new google.maps.Polyline({
          path: gridPathToLatLng(c.route, bounds),
          strokeColor: color,
          strokeOpacity: c.status === "CLEAR" ? 0.95 : 0.78,
          strokeWeight: c.role === "PRIMARY" ? 4.5 : 3,
          clickable: false,
          map,
        });
        polylinesRef.current.push(pl);
      }
    }

    if (showRoutes && unitRoutes.length) {
      for (const ur of unitRoutes) {
        if (ur.path.length < 2) continue;
        const pl = new google.maps.Polyline({
          path: gridPathToLatLng(ur.path, bounds),
          strokeColor: ur.color,
          strokeOpacity: 0.9,
          strokeWeight: 2.5,
          clickable: false,
          map,
        });
        polylinesRef.current.push(pl);
      }
    }

    return () => {
      for (const pl of polylinesRef.current) pl.setMap(null);
      polylinesRef.current = [];
    };
  }, [map, corridors, showCorridors, showRoutes, unitRoutes]);

  useEffect(() => {
    if (!map) return;
    if (selectedBoxRef.current) {
      selectedBoxRef.current.setMap(null);
      selectedBoxRef.current = null;
    }
    if (!selectedCell) return;
    const nw = gridToLatLng(selectedCell.row - 0.5, selectedCell.col - 0.5, bounds);
    const se = gridToLatLng(selectedCell.row + 0.5, selectedCell.col + 0.5, bounds);
    const rect = new google.maps.Rectangle({
      bounds: { north: nw.lat, south: se.lat, west: nw.lng, east: se.lng },
      strokeColor: "#f97316",
      strokeWeight: 2,
      fillColor: "#f97316",
      fillOpacity: 0.25,
      clickable: false,
      map,
    });
    selectedBoxRef.current = rect;
    return () => {
      rect.setMap(null);
      selectedBoxRef.current = null;
    };
  }, [map, selectedCell]);

  return null;
}

/** Open-source Leaflet fallback using OpenTopoMap / OpenStreetMap tiles (or clean offline canvas when offlineMode=true). */
function OpenSourceLeafletMap({
  rasterUrl,
  opacity,
  corridors,
  showCorridors,
  showRoutes,
  showAssets,
  showUnits,
  dataset,
  snapshot,
  selectedCell,
  onSelectCell,
  osmBase,
  dark,
  offlineMode,
  liveLocation,
  panRequest,
  eonetEvents,
  showEonet,
}: {
  rasterUrl: string;
  opacity: number;
  corridors?: AccessCorridor[];
  showCorridors: boolean;
  showRoutes: boolean;
  showAssets: boolean;
  showUnits: boolean;
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  selectedCell: GridCoord | null;
  onSelectCell: (coord: GridCoord) => void;
  osmBase: OsmBaseType;
  dark: boolean;
  offlineMode: boolean;
  liveLocation: LiveLocationState | null;
  panRequest: { mode: "user" | "grid"; seq: number } | null;
  eonetEvents: NasaSummaryPayload["recentOpenEvents"];
  showEonet: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const labelTileRef = useRef<L.TileLayer | null>(null);
  const imageRef = useRef<L.ImageOverlay | null>(null);
  const vectorGroupRef = useRef<L.LayerGroup | null>(null);
  const userGroupRef = useRef<L.LayerGroup | null>(null);
  const eonetGroupRef = useRef<L.LayerGroup | null>(null);
  const bounds = useMemo(() => getDatasetBounds(dataset), [dataset]);
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;
  const onSelectRef = useRef(onSelectCell);
  onSelectRef.current = onSelectCell;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const initialCenter = boundsCenter(boundsRef.current);
    const map = L.map(containerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });
    map.fitBounds([
      [boundsRef.current.south, boundsRef.current.west],
      [boundsRef.current.north, boundsRef.current.east],
    ]);
    vectorGroupRef.current = L.layerGroup().addTo(map);
    eonetGroupRef.current = L.layerGroup().addTo(map);
    userGroupRef.current = L.layerGroup().addTo(map);
    map.on("click", (ev: L.LeafletMouseEvent) => {
      const cell = latLngToGrid(ev.latlng.lat, ev.latlng.lng, boundsRef.current);
      if (cell) onSelectRef.current(cell);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      labelTileRef.current = null;
      imageRef.current = null;
      vectorGroupRef.current = null;
      eonetGroupRef.current = null;
      userGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds([
      [bounds.south, bounds.west],
      [bounds.north, bounds.east],
    ]);
  }, [bounds.north, bounds.south, bounds.west, bounds.east]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
      tileRef.current = null;
    }
    if (labelTileRef.current) {
      map.removeLayer(labelTileRef.current);
      labelTileRef.current = null;
    }
    if (offlineMode) return;
    const spec = OSM_TILE_SPECS[osmBase];
    tileRef.current = L.tileLayer(spec.url, {
      maxZoom: spec.maxZoom,
      attribution: spec.attribution,
      crossOrigin: true,
      zIndex: 1,
    }).addTo(map);
    if (spec.labelOverlayUrl) {
      labelTileRef.current = L.tileLayer(spec.labelOverlayUrl, {
        maxZoom: spec.maxZoom,
        opacity: 0.85,
        crossOrigin: true,
        zIndex: 2,
      }).addTo(map);
    }
  }, [osmBase, offlineMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !rasterUrl) return;
    const leafletBounds: L.LatLngBoundsExpression = [
      [bounds.south, bounds.west],
      [bounds.north, bounds.east],
    ];
    if (imageRef.current) {
      imageRef.current.setUrl(rasterUrl);
      imageRef.current.setOpacity(opacity);
      imageRef.current.setBounds(L.latLngBounds(leafletBounds));
    } else {
      imageRef.current = L.imageOverlay(rasterUrl, leafletBounds, {
        opacity,
        interactive: false,
      }).addTo(map);
    }
  }, [rasterUrl, opacity, bounds]);

  useEffect(() => {
    const group = vectorGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 6.4km × 6.4km domain boundary
    L.rectangle(
      [
        [bounds.south, bounds.west],
        [bounds.north, bounds.east],
      ],
      {
        color: dark ? "#f4f4f0" : "#0a0b0a",
        weight: 1.5,
        fillOpacity: 0,
        dashArray: "5 4",
        interactive: false,
      },
    ).addTo(group);

    if (showCorridors && corridors?.length) {
      for (const c of corridors) {
        if (!c.route.length) continue;
        const color =
          c.status === "CLEAR"
            ? "#4a6b48"
            : c.status === "CAUTION"
              ? "#9c7e5e"
              : "#ea580c";
        L.polyline(
          c.route.map((p) => {
            const ll = gridToLatLng(p.row, p.col, bounds);
            return [ll.lat, ll.lng] as [number, number];
          }),
          {
            color,
            weight: c.role === "PRIMARY" ? 4.5 : 3,
            opacity: c.status === "CLEAR" ? 0.95 : 0.78,
            interactive: false,
          },
        )
          .bindTooltip(`${c.label} (${c.status})`, { sticky: true })
          .addTo(group);
      }
    }

    if (showRoutes) {
      for (const u of snapshot.units) {
        if (!u.route || u.route.length < 2) continue;
        L.polyline(
          u.route.map((p) => {
            const ll = gridToLatLng(p.row, p.col, bounds);
            return [ll.lat, ll.lng] as [number, number];
          }),
          {
            color: u.state === "SUPPRESSING" ? "#f97316" : "#111211",
            weight: 2.5,
            opacity: 0.85,
            dashArray: "4 3",
            interactive: false,
          },
        ).addTo(group);
      }
    }

    if (showAssets) {
      for (const asset of dataset.assets) {
        const ll = gridToLatLng(asset.row, asset.col, bounds);
        L.circleMarker([ll.lat, ll.lng], {
          radius: 5.5,
          color: "#f4f4f0",
          weight: 1.5,
          fillColor: "#111211",
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<strong>${asset.name}</strong><br/>${asset.type} · Weight ${asset.priorityWeight}<br/>Grid (${asset.row}, ${asset.col})`,
          )
          .addTo(group);
      }
    }

    if (showUnits) {
      for (const u of snapshot.units) {
        const ll = gridToLatLng(u.position.row, u.position.col, bounds);
        const fill =
          u.state === "SUPPRESSING"
            ? "#ea580c"
            : u.state === "MOVING" || u.state === "ASSIGNED"
              ? "#5e7d5c"
              : "#383e37";
        L.circleMarker([ll.lat, ll.lng], {
          radius: 6.5,
          color: "#ffffff",
          weight: 2,
          fillColor: fill,
          fillOpacity: 1,
        })
          .bindPopup(
            `<strong>${u.callsign}</strong><br/>${u.movementProfile} · ${u.state}<br/>Cap: ${Math.round(u.remainingCapacity)}/${u.operationalCapacity}`,
          )
          .addTo(group);
      }
    }

    if (selectedCell) {
      const nw = gridToLatLng(selectedCell.row - 0.5, selectedCell.col - 0.5, bounds);
      const se = gridToLatLng(selectedCell.row + 0.5, selectedCell.col + 0.5, bounds);
      L.rectangle(
        [
          [se.lat, nw.lng],
          [nw.lat, se.lng],
        ],
        {
          color: "#f97316",
          weight: 2,
          fillColor: "#f97316",
          fillOpacity: 0.25,
          interactive: false,
        },
      ).addTo(group);
    }
  }, [dataset.assets, snapshot.units, corridors, showCorridors, showRoutes, showAssets, showUnits, selectedCell, dark, bounds]);

  useEffect(() => {
    const group = eonetGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showEonet) return;
    for (const ev of eonetEvents) {
      if (ev.lat === null || ev.lon === null) continue;
      L.circleMarker([ev.lat, ev.lon], {
        radius: 6,
        color: "#ffffff",
        weight: 1.5,
        fillColor: "#dc2626",
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<strong>NASA EONET OPEN</strong><br/>${ev.title}<br/>${ev.date ? ev.date.slice(0, 16).replace("T", " ") + " UTC" : ""}`,
        )
        .addTo(group);
    }
  }, [eonetEvents, showEonet]);

  useEffect(() => {
    const group = userGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!liveLocation) return;

    const ll: [number, number] = [liveLocation.lat, liveLocation.lng];
    L.circle(ll, {
      radius: Math.max(8, liveLocation.accuracyM),
      color: "#2563eb",
      weight: 1.5,
      opacity: 0.7,
      fillColor: "#3b82f6",
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(group);

    const speedPart =
      liveLocation.speedMps !== null ? ` · ${(liveLocation.speedMps * 3.6).toFixed(1)} km/h` : "";
    const headingPart =
      liveLocation.headingDeg !== null ? ` · HDG ${Math.round(liveLocation.headingDeg)}°` : "";
    L.circleMarker(ll, {
      radius: 8,
      color: "#ffffff",
      weight: 2.5,
      fillColor: "#2563eb",
      fillOpacity: 1,
    })
      .bindTooltip(
        `Your live location · ${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)} (±${Math.round(liveLocation.accuracyM)}m${speedPart}${headingPart})`,
        { direction: "top" },
      )
      .addTo(group);
  }, [liveLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !panRequest) return;
    if (panRequest.mode === "user" && liveLocation) {
      map.flyTo([liveLocation.lat, liveLocation.lng], Math.max(map.getZoom(), 15), {
        duration: 0.7,
      });
    } else if (panRequest.mode === "grid") {
      map.flyToBounds(
        [
          [bounds.south, bounds.west],
          [bounds.north, bounds.east],
        ],
        { duration: 0.7 },
      );
    }
  }, [panRequest, liveLocation, bounds]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full z-0"
      style={{ background: dark ? "#141614" : "#dfe3dc" }}
      aria-label="Open-source interactive wildfire map"
    />
  );
}

export function RealGeoMap({
  dataset,
  snapshot,
  riskLayer,
  baseLayer,
  overlays,
  selectedCell,
  onSelectCell,
  dark,
  offlineMode = false,
  corridors,
  dnbrGrid,
  heightClass = "h-[460px]",
  onIngestRealLocation,
}: RealGeoMapProps) {
  const hasKey = Boolean(MAPS_API_KEY);
  const bounds = useMemo(() => getDatasetBounds(dataset), [dataset]);
  const gridCenter = useMemo(() => boundsCenter(bounds), [bounds]);
  // Default to free, keyless realistic open-source satellite/terrain Leaflet tiles.
  // Google Maps remains selectable when a valid key is configured.
  const [preferredEngine, setPreferredEngine] = useState<GeoEngine>("osm");
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [googleBase, setGoogleBase] = useState<GoogleBaseType>("terrain");
  const [osmBase, setOsmBase] = useState<OsmBaseType>("satellite");
  const [overlayOpacity, setOverlayOpacity] = useState<number>(0.68);
  const [popup, setPopup] = useState<MarkerPopupState | null>(null);
  const [liveLocation, setLiveLocation] = useState<LiveLocationState | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [trackingLive, setTrackingLive] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [ingestingHere, setIngestingHere] = useState<boolean>(false);
  const [eonetEvents, setEonetEvents] = useState<NasaSummaryPayload["recentOpenEvents"]>([]);
  const [showEonet, setShowEonet] = useState<boolean>(true);
  const [panRequest, setPanRequest] = useState<{ mode: "user" | "grid"; seq: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const centeredOnceRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    api
      .getNasaSummary()
      .then((res) => {
        if (active) setEonetEvents(res.recentOpenEvents ?? []);
      })
      .catch(() => {
        // Non-fatal if summary unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const stopLiveLocation = () => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTrackingLive(false);
    setLocating(false);
  };

  const toggleLiveLocation = () => {
    if (trackingLive || locating) {
      stopLiveLocation();
      return;
    }
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocationError("Geolocation API is not supported in this browser.");
      return;
    }
    setLocationError(null);
    setLocating(true);
    centeredOnceRef.current = false;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next: LiveLocationState = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
          headingDeg: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
          speedMps: Number.isFinite(pos.coords.speed) ? pos.coords.speed : null,
          updatedAt: pos.timestamp,
        };
        setLiveLocation(next);
        setLocating(false);
        setTrackingLive(true);
        setLocationError(null);
        if (!centeredOnceRef.current) {
          centeredOnceRef.current = true;
          setPanRequest((p) => ({ mode: "user", seq: (p?.seq ?? 0) + 1 }));
        }
      },
      (err) => {
        const msg =
          err.code === 1
            ? "Location permission denied. Allow location access in your browser site settings."
            : err.code === 2
              ? "Location unavailable from device GPS / network."
              : "Location request timed out. Try again or check OS location services.";
        setLocationError(msg);
        stopLiveLocation();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      },
    );
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const distanceToGridKm = useMemo(() => {
    if (!liveLocation) return null;
    return haversineDistanceKm(
      liveLocation.lat,
      liveLocation.lng,
      gridCenter.lat,
      gridCenter.lng,
    );
  }, [liveLocation, gridCenter]);

  useEffect(() => {
    const onFallback = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail || "unavailable";
      setFallbackReason(detail);
      setPreferredEngine("osm");
    };
    window.addEventListener("gmp-map-fallback", onFallback);
    return () => window.removeEventListener("gmp-map-fallback", onFallback);
  }, []);

  const activeEngine: GeoEngine =
    offlineMode || !hasKey || fallbackReason ? "osm" : preferredEngine;

  const rasterUrl = useMemo(
    () =>
      renderFireRasterDataUrl({
        dataset,
        snapshot,
        riskLayer,
        baseLayer,
        showFireState: overlays.fireState,
        showSuppression: overlays.suppression,
        dnbrGrid,
        transparentBackdrop: true,
      }),
    [
      dataset,
      snapshot,
      riskLayer,
      baseLayer,
      overlays.fireState,
      overlays.suppression,
      dnbrGrid,
    ],
  );

  const unitRoutes = useMemo(
    () =>
      snapshot.units.map((u) => ({
        id: u.unitId,
        path: u.route,
        color: u.state === "SUPPRESSING" ? "#f97316" : "#f4f4f0",
      })),
    [snapshot.units],
  );

  const statusNote = offlineMode
    ? "Offline local mode — open-source map frame active (no external tile requests)"
    : fallbackReason
      ? `Google Maps fallback active (${fallbackReason}) — switched to free open-source map`
      : activeEngine === "osm"
        ? `Free keyless basemap: ${OSM_TILE_SPECS[osmBase].label}${osmBase === "satellite" ? " (Esri World Imagery + labels)" : ""}`
        : null;

  return (
    <div className="surface overflow-hidden flex flex-col">
      {/* Compact Curved Map Control Strip */}
      <div className="px-3 py-2 border-b border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Engine Switch */}
          <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => {
                if (hasKey && !offlineMode && !fallbackReason) setPreferredEngine("google");
              }}
              disabled={!hasKey || offlineMode || Boolean(fallbackReason)}
              className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                activeEngine === "google"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
              title={
                offlineMode
                  ? "Unavailable in offline mode"
                  : !hasKey
                    ? "Google Maps key not configured"
                    : "Google Maps Platform"
              }
            >
              Google Maps
            </button>
            <button
              type="button"
              onClick={() => setPreferredEngine("osm")}
              className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer ${
                activeEngine === "osm"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Open-Source
            </button>
          </div>

          {/* Basemap Style */}
          {activeEngine === "google" ? (
            <div className="inline-flex items-center gap-1 pl-1">
              {(["terrain", "hybrid", "roadmap"] as GoogleBaseType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setGoogleBase(t)}
                  className={`px-2 py-0.5 rounded-full font-mono uppercase text-[10px] border transition-colors cursor-pointer ${
                    googleBase === t
                      ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                      : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {t === "hybrid" ? "Satellite" : t}
                </button>
              ))}
            </div>
          ) : (
            <div className="inline-flex flex-wrap items-center gap-1 pl-1">
              {(["satellite", "terrain", "topo", "street", "dark"] as OsmBaseType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOsmBase(t)}
                  className={`px-2 py-0.5 rounded-full font-mono uppercase text-[10px] border transition-colors cursor-pointer ${
                    osmBase === t
                      ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                      : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {OSM_TILE_SPECS[t].label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Location & Overlay Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleLiveLocation}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] border transition-colors cursor-pointer ${
              trackingLive
                ? "border-blue-500 bg-blue-500/15 text-blue-500"
                : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-blue-500 hover:text-blue-500"
            }`}
            title="Start or stop continuous live GPS tracking in browser"
          >
            {locating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <LocateFixed className="w-3 h-3" />
            )}
            {locating ? "Locating…" : trackingLive ? "Live GPS ON" : "Live GPS"}
          </button>

          {liveLocation && onIngestRealLocation && (
            <button
              type="button"
              disabled={ingestingHere || offlineMode}
              onClick={async () => {
                setIngestingHere(true);
                setLocationError(null);
                try {
                  await onIngestRealLocation(liveLocation.lat, liveLocation.lng);
                } catch (err) {
                  setLocationError(err instanceof Error ? err.message : "Failed to load real terrain here");
                } finally {
                  setIngestingHere(false);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
              title="Fetch real DEM elevation, OSM roads/water/buildings & Open-Meteo weather at your GPS location"
            >
              {ingestingHere ? "Loading Real Data…" : "Simulate Here"}
            </button>
          )}

          {eonetEvents.length > 0 && (
            <button
              type="button"
              onClick={() => setShowEonet((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border transition-colors cursor-pointer ${
                showEonet
                  ? "border-red-500 bg-red-500/15 text-red-500"
                  : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
              }`}
              title="Toggle live NASA EONET open global wildfire markers"
            >
              EONET ({eonetEvents.length})
            </button>
          )}

          {liveLocation && (
            <button
              type="button"
              onClick={() => setPanRequest((p) => ({ mode: "user", seq: (p?.seq ?? 0) + 1 }))}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
              title="Center map on your current location"
            >
              <Crosshair className="w-3 h-3 text-blue-500" />
              Me
            </button>
          )}

          <button
            type="button"
            onClick={() => setPanRequest((p) => ({ mode: "grid", seq: (p?.seq ?? 0) + 1 }))}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            title="Jump back to Nilgiris fire simulation grid"
          >
            <MapPin className="w-3 h-3 text-[var(--fire)]" />
            Fire Grid
          </button>

          <label className="flex items-center gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
            <Layers className="w-3 h-3 text-[var(--sage)]" />
            <span>Overlay {Math.round(overlayOpacity * 100)}%</span>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              className="w-20"
              aria-label="Simulation overlay opacity"
            />
          </label>
        </div>
      </div>

      {statusNote && (
        <div className="px-3 py-1.5 border-b border-[var(--rule)] bg-[var(--bg-terrain)] text-[10px] font-mono text-[var(--ink-secondary)] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0" />
            <span>{statusNote}</span>
          </span>
          {liveLocation && (
            <span className="text-blue-500">
              GPS {liveLocation.lat.toFixed(4)}°N, {liveLocation.lng.toFixed(4)}°E (±{Math.round(liveLocation.accuracyM)}m
              {distanceToGridKm !== null ? ` · ${distanceToGridKm.toFixed(1)} km from grid` : ""})
            </span>
          )}
        </div>
      )}

      {locationError && (
        <div className="px-3 py-1.5 border-b border-[var(--fire)] bg-[var(--fire-soft)] text-[10px] font-mono text-[var(--ink)]">
          {locationError}
        </div>
      )}

      {/* Map Viewport (explicit height prevents collapse per CF2) */}
      <div className={`relative w-full ${heightClass}`}>
        {activeEngine === "google" ? (
          <MapsErrorBoundary
            onError={(reason) => {
              setFallbackReason(reason);
              setPreferredEngine("osm");
            }}
          >
            <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
              <GoogleMap
                style={{ width: "100%", height: "100%" }}
                defaultCenter={gridCenter}
                defaultZoom={13}
                mapId="DEMO_MAP_ID"
                mapTypeId={googleBase}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={true}
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                onClick={(ev) => {
                  const ll = ev.detail.latLng;
                  if (!ll) return;
                  const cell = latLngToGrid(ll.lat, ll.lng, bounds);
                  if (cell) onSelectCell(cell);
                }}
              >
                <GoogleVectorAndRasterLayers
                  rasterUrl={rasterUrl}
                  opacity={overlayOpacity}
                  bounds={bounds}
                  corridors={corridors}
                  showCorridors={Boolean(overlays.corridors)}
                  showRoutes={Boolean(overlays.routes)}
                  unitRoutes={unitRoutes}
                  selectedCell={selectedCell}
                  mapTypeId={googleBase}
                  dark={dark}
                  liveLocation={liveLocation}
                  panRequest={panRequest}
                />

                {liveLocation && (
                  <AdvancedMarker
                    position={{ lat: liveLocation.lat, lng: liveLocation.lng }}
                    title={`Your live location (±${Math.round(liveLocation.accuracyM)}m)`}
                    onClick={() =>
                      setPopup({
                        id: "user-live-gps",
                        title: "Your Live Location",
                        subtitle: `${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)} · ±${Math.round(liveLocation.accuracyM)}m${
                          distanceToGridKm !== null ? ` · ${distanceToGridKm.toFixed(1)} km from fire grid` : ""
                        }`,
                        lat: liveLocation.lat,
                        lng: liveLocation.lng,
                      })
                    }
                  >
                    <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md dispatch-pulse cursor-pointer" />
                  </AdvancedMarker>
                )}

                {overlays.assets &&
                  dataset.assets.map((asset) => {
                    const pos = gridToLatLng(asset.row, asset.col, bounds);
                    return (
                      <AdvancedMarker
                        key={asset.assetId}
                        position={pos}
                        title={asset.name}
                        onClick={() =>
                          setPopup({
                            id: asset.assetId,
                            title: asset.name,
                            subtitle: `${asset.type} · Weight ${asset.priorityWeight} · Grid (${asset.row}, ${asset.col})`,
                            lat: pos.lat,
                            lng: pos.lng,
                          })
                        }
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-[#111211] border-2 border-[#f4f4f0] shadow-sm cursor-pointer" />
                      </AdvancedMarker>
                    );
                  })}

                {overlays.units &&
                  snapshot.units.map((u) => {
                    const pos = gridToLatLng(u.position.row, u.position.col, bounds);
                    const bg =
                      u.state === "SUPPRESSING"
                        ? "#ea580c"
                        : u.state === "MOVING" || u.state === "ASSIGNED"
                          ? "#5e7d5c"
                          : "#383e37";
                    return (
                      <AdvancedMarker
                        key={u.unitId}
                        position={pos}
                        title={`${u.callsign} (${u.state})`}
                        onClick={() =>
                          setPopup({
                            id: u.unitId,
                            title: `${u.callsign} — ${u.state}`,
                            subtitle: `${u.movementProfile} · Cap ${Math.round(u.remainingCapacity)}/${u.operationalCapacity}`,
                            lat: pos.lat,
                            lng: pos.lng,
                          })
                        }
                      >
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] leading-none font-mono font-bold text-white border-[1.5px] border-white/95 shadow-sm cursor-pointer select-none transition-transform hover:scale-110"
                          style={{ backgroundColor: bg }}
                        >
                          {unitShortCode(u.callsign, u.unitId)}
                        </div>
                      </AdvancedMarker>
                    );
                  })}

                {popup && (
                  <InfoWindow
                    position={{ lat: popup.lat, lng: popup.lng }}
                    onCloseClick={() => setPopup(null)}
                  >
                    <div className="text-[#111211] text-xs p-0.5">
                      <div className="font-semibold">{popup.title}</div>
                      <div className="text-[11px] text-[#555]">{popup.subtitle}</div>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          </MapsErrorBoundary>
        ) : (
          <OpenSourceLeafletMap
            rasterUrl={rasterUrl}
            opacity={overlayOpacity}
            corridors={corridors}
            showCorridors={Boolean(overlays.corridors)}
            showRoutes={Boolean(overlays.routes)}
            showAssets={Boolean(overlays.assets)}
            showUnits={Boolean(overlays.units)}
            dataset={dataset}
            snapshot={snapshot}
            selectedCell={selectedCell}
            onSelectCell={onSelectCell}
            osmBase={osmBase}
            dark={dark}
            offlineMode={offlineMode}
            liveLocation={liveLocation}
            panRequest={panRequest}
            eonetEvents={eonetEvents}
            showEonet={showEonet}
          />
        )}
      </div>

      {/* Footer Coordinate Bar */}
      <div className="px-3 py-1.5 border-t border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="w-3 h-3 text-[var(--fire)]" />
          {dataset.datasetVersionId} · 64×64 · {Math.abs(gridCenter.lat).toFixed(4)}°{gridCenter.lat >= 0 ? "N" : "S"},{" "}
          {Math.abs(gridCenter.lng).toFixed(4)}°{gridCenter.lng >= 0 ? "E" : "W"}
        </span>
        <span>
          {activeEngine === "google"
            ? "Engine: Google Maps Platform"
            : `Engine: Open-Source Leaflet (${OSM_TILE_SPECS[osmBase].label})`}
          {" · Click inside box to inspect cell"}
        </span>
      </div>
    </div>
  );
}
