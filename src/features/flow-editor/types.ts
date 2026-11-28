export type FlowTool =
  | "select"
  | "wall"
  | "room-rect"
  | "room-l"
  | "door-single"
  | "door-double"
  | "door-sliding"
  | "window"
  | "dimension"
  | "text"
  | "eraser"
  | "pan";

export type FlowUnit = "m" | "ft";

export type FloorMaterialId =
  | "oak-parquet"
  | "walnut-plank"
  | "ceramic-tile"
  | "marble-stone"
  | "carpet-slate"
  | "concrete"
  | "grass";

export interface WallNode {
  id: string;
  x: number; // meters
  y: number; // meters (2D plan Y -> 3D Z)
  floorId: string;
}

export interface WallSegment {
  id: string;
  startNodeId: string;
  endNodeId: string;
  thickness: number; // meters, default 0.18
  height: number; // meters, default 2.8
  color: string;
  floorId: string;
}

export type OpeningKind = "door-single" | "door-double" | "door-sliding" | "window";

export interface WallOpening {
  id: string;
  wallId: string;
  kind: OpeningKind;
  t: number; // 0..1 position along wall
  width: number; // meters
  height: number; // meters
  sillHeight: number; // 0 for doors, 0.9 for windows
  flipSwing: boolean;
  flipSide: boolean;
}

export interface RoomZone {
  id: string;
  name: string;
  polygon: [number, number][]; // world [x, y] meters
  areaM2: number;
  centroid: [number, number];
  floorMaterial: FloorMaterialId;
  floorId: string;
}

export interface FlowItem {
  id: string;
  catalogId: string;
  name: string;
  x: number;
  y: number;
  width: number; // meters
  depth: number; // meters
  height: number; // meters
  elevation: number; // meters from floor (e.g. 1.1m for wall TV/art)
  rotationDeg: number;
  color: string;
  floorId: string;
}

export interface FlowDimensionNote {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: string | number;
  label?: string;
  floorId: string;
}

export interface FlowTextLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  floorId: string;
}

export interface FlowFloor {
  id: string;
  name: string;
  elevation: number; // meters
  height: number;
}

export interface FlowCatalogDef {
  id: string;
  name: string;
  category: "Living & Seating" | "Bedroom" | "Dining & Kitchen" | "Bathroom" | "Office & AV" | "Stairs & Decor";
  width: number;
  depth: number;
  height: number;
  elevation: number;
  color: string;
  symbol:
    | "sofa"
    | "l-sofa"
    | "armchair"
    | "coffee-table"
    | "bed-queen"
    | "bed-single"
    | "nightstand"
    | "wardrobe"
    | "dining-4"
    | "dining-6"
    | "kitchen-counter"
    | "kitchen-island"
    | "stove"
    | "fridge"
    | "toilet"
    | "sink"
    | "shower"
    | "bathtub"
    | "desk"
    | "office-chair"
    | "wall-tv"
    | "wall-art"
    | "av-rack"
    | "speaker-pa"
    | "stairs"
    | "plant";
}
