import type { FloorMaterialId, FlowCatalogDef } from "../types";

export const FLOOR_MATERIALS: {
  id: FloorMaterialId;
  name: string;
  color2d: string;
  color3d: string;
}[] = [
  { id: "oak-parquet", name: "Warm Oak Parquet", color2d: "#fef3c7", color3d: "#c29263" },
  { id: "walnut-plank", name: "American Walnut", color2d: "#fde68a", color3d: "#6b4226" },
  { id: "ceramic-tile", name: "Ceramic Tile", color2d: "#f1f5f9", color3d: "#e2e8f0" },
  { id: "marble-stone", name: "Travertine Marble", color2d: "#fafaf9", color3d: "#e7e5e4" },
  { id: "carpet-slate", name: "Acoustic Carpet", color2d: "#e2e8f0", color3d: "#64748b" },
  { id: "concrete", name: "Polished Concrete", color2d: "#e5e7eb", color3d: "#9ca3af" },
  { id: "grass", name: "Courtyard Turf", color2d: "#dcfce7", color3d: "#4d7c0f" },
];

export const FLOW_CATALOG: FlowCatalogDef[] = [
  // Living & Seating
  { id: "cat-sofa-3", name: "3-Seater Sofa", category: "Living & Seating", width: 2.2, depth: 0.92, height: 0.82, elevation: 0, color: "#64748b", symbol: "sofa" },
  { id: "cat-sofa-l", name: "L-Shaped Sectional", category: "Living & Seating", width: 2.7, depth: 1.9, height: 0.82, elevation: 0, color: "#475569", symbol: "l-sofa" },
  { id: "cat-armchair", name: "Lounge Armchair", category: "Living & Seating", width: 0.85, depth: 0.85, height: 0.8, elevation: 0, color: "#d97706", symbol: "armchair" },
  { id: "cat-coffee", name: "Coffee Table", category: "Living & Seating", width: 1.2, depth: 0.65, height: 0.42, elevation: 0, color: "#92400e", symbol: "coffee-table" },

  // Bedroom
  { id: "cat-bed-queen", name: "Queen Bed + Pillows", category: "Bedroom", width: 1.65, depth: 2.1, height: 0.95, elevation: 0, color: "#f8fafc", symbol: "bed-queen" },
  { id: "cat-bed-single", name: "Single Bed", category: "Bedroom", width: 1.0, depth: 2.0, height: 0.85, elevation: 0, color: "#e2e8f0", symbol: "bed-single" },
  { id: "cat-nightstand", name: "Nightstand", category: "Bedroom", width: 0.48, depth: 0.45, height: 0.55, elevation: 0, color: "#78350f", symbol: "nightstand" },
  { id: "cat-wardrobe", name: "Sliding Wardrobe", category: "Bedroom", width: 1.8, depth: 0.6, height: 2.2, elevation: 0, color: "#cbd5e1", symbol: "wardrobe" },

  // Dining & Kitchen
  { id: "cat-dining-4", name: "Dining Table + 4 Chairs", category: "Dining & Kitchen", width: 1.5, depth: 1.3, height: 0.78, elevation: 0, color: "#c29263", symbol: "dining-4" },
  { id: "cat-dining-6", name: "Dining Table + 6 Chairs", category: "Dining & Kitchen", width: 2.1, depth: 1.45, height: 0.78, elevation: 0, color: "#92400e", symbol: "dining-6" },
  { id: "cat-k-counter", name: "Kitchen Counter + Sink", category: "Dining & Kitchen", width: 2.4, depth: 0.65, height: 0.9, elevation: 0, color: "#e2e8f0", symbol: "kitchen-counter" },
  { id: "cat-k-island", name: "Kitchen Island", category: "Dining & Kitchen", width: 2.2, depth: 1.0, height: 0.92, elevation: 0, color: "#cbd5e1", symbol: "kitchen-island" },
  { id: "cat-stove", name: "4-Burner Stove / Cooktop", category: "Dining & Kitchen", width: 0.75, depth: 0.65, height: 0.9, elevation: 0, color: "#334155", symbol: "stove" },
  { id: "cat-fridge", name: "Double-Door Fridge", category: "Dining & Kitchen", width: 0.9, depth: 0.75, height: 1.9, elevation: 0, color: "#94a3b8", symbol: "fridge" },

  // Bathroom
  { id: "cat-toilet", name: "WC Toilet", category: "Bathroom", width: 0.45, depth: 0.7, height: 0.78, elevation: 0, color: "#f8fafc", symbol: "toilet" },
  { id: "cat-sink", name: "Bathroom Vanity Sink", category: "Bathroom", width: 0.85, depth: 0.52, height: 0.85, elevation: 0, color: "#f1f5f9", symbol: "sink" },
  { id: "cat-shower", name: "Walk-In Glass Shower", category: "Bathroom", width: 1.05, depth: 1.05, height: 2.1, elevation: 0, color: "#bae6fd", symbol: "shower" },
  { id: "cat-bathtub", name: "Freestanding Bathtub", category: "Bathroom", width: 1.7, depth: 0.8, height: 0.58, elevation: 0, color: "#f8fafc", symbol: "bathtub" },

  // Office & AV
  { id: "cat-desk", name: "Executive Desk + Monitor", category: "Office & AV", width: 1.6, depth: 0.78, height: 0.75, elevation: 0, color: "#c29263", symbol: "desk" },
  { id: "cat-chair-off", name: "Swivel Office Chair", category: "Office & AV", width: 0.62, depth: 0.62, height: 1.0, elevation: 0, color: "#1e293b", symbol: "office-chair" },
  { id: "cat-wall-tv", name: "Wall-Mounted 65\" TV", category: "Office & AV", width: 1.45, depth: 0.1, height: 0.84, elevation: 1.15, color: "#0f172a", symbol: "wall-tv" },
  { id: "cat-wall-art", name: "Wall Hanging Art Frame", category: "Office & AV", width: 1.2, depth: 0.06, height: 0.85, elevation: 1.25, color: "#0284c7", symbol: "wall-art" },
  { id: "cat-av-rack", name: "42U AV Equipment Rack", category: "Office & AV", width: 0.65, depth: 0.8, height: 2.05, elevation: 0, color: "#1e293b", symbol: "av-rack" },
  { id: "cat-speaker", name: "PA Speaker / Monitor", category: "Office & AV", width: 0.45, depth: 0.45, height: 0.75, elevation: 0, color: "#334155", symbol: "speaker-pa" },

  // Stairs & Decor
  { id: "cat-stairs", name: "Straight Staircase", category: "Stairs & Decor", width: 1.1, depth: 2.8, height: 2.8, elevation: 0, color: "#c29263", symbol: "stairs" },
  { id: "cat-plant", name: "Indoor Potted Plant", category: "Stairs & Decor", width: 0.55, depth: 0.55, height: 1.35, elevation: 0, color: "#16a34a", symbol: "plant" },
];
