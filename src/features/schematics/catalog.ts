import type { Edge, Node } from "@xyflow/react";
import { EXTRA_DEVICE_TEMPLATES } from "./catalogDevicesExtra";
import type {
  DeviceTemplate,
  PatchBayDefinition,
  RackDefinition,
  SchematicEdgeData,
  SchematicNodeData,
  SchematicPreferences,
  ShowInfo,
  SignalTypeDef,
  SystemTemplateMeta,
  ViewOptions,
} from "./types";

export const SIGNAL_TYPES: SignalTypeDef[] = [
  // Video (16)
  { id: "12g-sdi", label: "12G-SDI", category: "Video", defaultColor: "#38bdf8", lineStyle: "solid", prefix: "V" },
  { id: "6g-sdi", label: "6G-SDI", category: "Video", defaultColor: "#0ea5e9", lineStyle: "solid", prefix: "V" },
  { id: "3g-sdi", label: "3G-SDI", category: "Video", defaultColor: "#0284c7", lineStyle: "solid", prefix: "V" },
  { id: "hd-sdi", label: "HD-SDI", category: "Video", defaultColor: "#7dd3fc", lineStyle: "solid", prefix: "V" },
  { id: "hdmi-21", label: "HDMI 2.1", category: "Video", defaultColor: "#22d3ee", lineStyle: "solid", prefix: "H" },
  { id: "hdmi-20", label: "HDMI 2.0", category: "Video", defaultColor: "#06b6d4", lineStyle: "solid", prefix: "H" },
  { id: "displayport", label: "DisplayPort", category: "Video", defaultColor: "#67e8f9", lineStyle: "solid", prefix: "DP" },
  { id: "usb-c-video", label: "USB-C Alt", category: "Video", defaultColor: "#a5f3fc", lineStyle: "dashed", prefix: "UC" },
  { id: "ndi-hb", label: "NDI High BW", category: "Video", defaultColor: "#60a5fa", lineStyle: "dashed", prefix: "NDI" },
  { id: "ndi-hx", label: "NDI|HX", category: "Video", defaultColor: "#93c5fd", lineStyle: "dotted", prefix: "NHX" },
  { id: "st2110-v", label: "SMPTE 2110-20", category: "Video", defaultColor: "#3b82f6", lineStyle: "solid", prefix: "2110" },
  { id: "hdbaset", label: "HDBaseT", category: "Video", defaultColor: "#2dd4bf", lineStyle: "solid", prefix: "HDBT" },
  { id: "sdvoe", label: "SDVoE", category: "Video", defaultColor: "#14b8a6", lineStyle: "solid", prefix: "SDV" },
  { id: "fiber-video", label: "Fiber Video", category: "Video", defaultColor: "#f0abfc", lineStyle: "dashed", prefix: "FV" },
  { id: "led-data", label: "LED Data", category: "Video", defaultColor: "#c084fc", lineStyle: "solid", prefix: "LED" },
  { id: "vga-comp", label: "Analog Video", category: "Video", defaultColor: "#94a3b8", lineStyle: "dotted", prefix: "AV" },

  // Audio (16)
  { id: "dante", label: "Dante", category: "Audio", defaultColor: "#34d399", lineStyle: "solid", prefix: "D" },
  { id: "aes67", label: "AES67", category: "Audio", defaultColor: "#10b981", lineStyle: "solid", prefix: "A67" },
  { id: "madi-coax", label: "MADI Coax", category: "Audio", defaultColor: "#6ee7b7", lineStyle: "solid", prefix: "MD" },
  { id: "madi-opt", label: "MADI Optical", category: "Audio", defaultColor: "#a7f3d0", lineStyle: "dashed", prefix: "MDO" },
  { id: "aes-ebu", label: "AES/EBU", category: "Audio", defaultColor: "#4ade80", lineStyle: "solid", prefix: "AES" },
  { id: "analog-mic", label: "Mic Level", category: "Audio", defaultColor: "#22c55e", lineStyle: "solid", prefix: "MIC" },
  { id: "analog-line", label: "Line Audio", category: "Audio", defaultColor: "#86efac", lineStyle: "solid", prefix: "A" },
  { id: "speaker-hi", label: "Speaker High-Z", category: "Audio", defaultColor: "#fbbf24", lineStyle: "solid", prefix: "SPK" },
  { id: "speaker-lo", label: "Speaker Low-Z", category: "Audio", defaultColor: "#f59e0b", lineStyle: "solid", prefix: "SPK" },
  { id: "spdif", label: "S/PDIF", category: "Audio", defaultColor: "#bef264", lineStyle: "dotted", prefix: "SPD" },
  { id: "toslink", label: "TOSLINK", category: "Audio", defaultColor: "#a3e635", lineStyle: "dashed", prefix: "OPT" },
  { id: "intercom", label: "Intercom / PL", category: "Audio", defaultColor: "#84cc16", lineStyle: "solid", prefix: "IC" },
  { id: "ifb", label: "IFB Audio", category: "Audio", defaultColor: "#d9f99d", lineStyle: "dotted", prefix: "IFB" },
  { id: "rf-ant", label: "RF Antenna", category: "Audio", defaultColor: "#f472b6", lineStyle: "dashed", prefix: "RF" },
  { id: "st2110-a", label: "SMPTE 2110-30", category: "Audio", defaultColor: "#16a34a", lineStyle: "solid", prefix: "A30" },
  { id: "usb-audio", label: "USB Audio", category: "Audio", defaultColor: "#99f6e4", lineStyle: "dotted", prefix: "UA" },

  // Network (13)
  { id: "eth-1g", label: "1GbE Cat6", category: "Network", defaultColor: "#818cf8", lineStyle: "solid", prefix: "E" },
  { id: "eth-10g", label: "10GbE Cat6A", category: "Network", defaultColor: "#6366f1", lineStyle: "solid", prefix: "E10" },
  { id: "poe-plus", label: "PoE+ / PoE++", category: "Network", defaultColor: "#a78bfa", lineStyle: "solid", prefix: "POE" },
  { id: "fiber-sm", label: "Fiber SM", category: "Network", defaultColor: "#facc15", lineStyle: "dashed", prefix: "FSM" },
  { id: "fiber-mm", label: "Fiber MM", category: "Network", defaultColor: "#2dd4bf", lineStyle: "dashed", prefix: "FMM" },
  { id: "sfp-10g", label: "10G SFP+", category: "Network", defaultColor: "#c4b5fd", lineStyle: "solid", prefix: "SFP" },
  { id: "sfp-25g", label: "25G/100G QSFP", category: "Network", defaultColor: "#a855f7", lineStyle: "solid", prefix: "QSFP" },
  { id: "av-vlan", label: "AV VLAN Trunk", category: "Network", defaultColor: "#7c3aed", lineStyle: "dashed", prefix: "VL" },
  { id: "mgmt-lan", label: "Mgmt LAN", category: "Network", defaultColor: "#94a3b8", lineStyle: "dotted", prefix: "MG" },
  { id: "wan-uplink", label: "WAN / Internet", category: "Network", defaultColor: "#38bdf8", lineStyle: "dashed", prefix: "WAN" },
  { id: "wifi-ap", label: "Wireless Link", category: "Network", defaultColor: "#bae6fd", lineStyle: "dotted", prefix: "WF" },
  { id: "thunderbolt", label: "Thunderbolt", category: "Network", defaultColor: "#e879f9", lineStyle: "solid", prefix: "TB" },
  { id: "usb-data", label: "USB 3.x Data", category: "Network", defaultColor: "#cbd5e1", lineStyle: "dotted", prefix: "USB" },

  // Control/Data (14)
  { id: "rs232", label: "RS-232", category: "Control/Data", defaultColor: "#fb923c", lineStyle: "solid", prefix: "C" },
  { id: "rs422", label: "RS-422 / Visca", category: "Control/Data", defaultColor: "#f97316", lineStyle: "solid", prefix: "422" },
  { id: "rs485", label: "RS-485", category: "Control/Data", defaultColor: "#ea580c", lineStyle: "solid", prefix: "485" },
  { id: "dmx512", label: "DMX512", category: "Control/Data", defaultColor: "#ec4899", lineStyle: "solid", prefix: "DMX" },
  { id: "sacn-artnet", label: "sACN / Art-Net", category: "Control/Data", defaultColor: "#f472b6", lineStyle: "dashed", prefix: "SACN" },
  { id: "dali2", label: "DALI-2 Bus", category: "Control/Data", defaultColor: "#fb7185", lineStyle: "solid", prefix: "DL" },
  { id: "ir-ctrl", label: "IR Emitter", category: "Control/Data", defaultColor: "#fda4af", lineStyle: "dotted", prefix: "IR" },
  { id: "gpio", label: "GPIO / Relay", category: "Control/Data", defaultColor: "#fdba74", lineStyle: "dotted", prefix: "IO" },
  { id: "midi", label: "MIDI", category: "Control/Data", defaultColor: "#e879f9", lineStyle: "dotted", prefix: "MID" },
  { id: "tally", label: "Tally", category: "Control/Data", defaultColor: "#f43f5e", lineStyle: "dashed", prefix: "TLY" },
  { id: "kvm", label: "KVM", category: "Control/Data", defaultColor: "#c084fc", lineStyle: "solid", prefix: "KVM" },
  { id: "crestron-cresnet", label: "Cresnet", category: "Control/Data", defaultColor: "#38bdf8", lineStyle: "dashed", prefix: "CR" },
  { id: "qsys-qlan", label: "Q-LAN Control", category: "Control/Data", defaultColor: "#60a5fa", lineStyle: "solid", prefix: "QL" },
  { id: "can-bus", label: "Telemetry / CAN", category: "Control/Data", defaultColor: "#fcd34d", lineStyle: "dotted", prefix: "CAN" },

  // Sync/Clock (8)
  { id: "genlock", label: "Tri-Level Genlock", category: "Sync/Clock", defaultColor: "#facc15", lineStyle: "solid", prefix: "GL" },
  { id: "blackburst", label: "Blackburst", category: "Sync/Clock", defaultColor: "#eab308", lineStyle: "solid", prefix: "BB" },
  { id: "wordclock", label: "Word Clock", category: "Sync/Clock", defaultColor: "#fde047", lineStyle: "solid", prefix: "WC" },
  { id: "ltc-timecode", label: "LTC Timecode", category: "Sync/Clock", defaultColor: "#fef08a", lineStyle: "dashed", prefix: "LTC" },
  { id: "ptp-v2", label: "PTP v2 (IEEE 1588)", category: "Sync/Clock", defaultColor: "#fcd34d", lineStyle: "dashed", prefix: "PTP" },
  { id: "gps-10mhz", label: "10MHz Ref", category: "Sync/Clock", defaultColor: "#fbbf24", lineStyle: "dotted", prefix: "REF" },
  { id: "led-genlock", label: "LED Sync", category: "Sync/Clock", defaultColor: "#f59e0b", lineStyle: "solid", prefix: "LS" },
  { id: "midi-tc", label: "MTC Sync", category: "Sync/Clock", defaultColor: "#fde68a", lineStyle: "dotted", prefix: "MTC" },

  // Power (8)
  { id: "ac-mains", label: "AC 120/230V", category: "Power", defaultColor: "#ef4444", lineStyle: "solid", prefix: "P" },
  { id: "ac-20a", label: "AC 20A Twist", category: "Power", defaultColor: "#dc2626", lineStyle: "solid", prefix: "P20" },
  { id: "ac-3phase", label: "3-Phase AC", category: "Power", defaultColor: "#b91c1c", lineStyle: "solid", prefix: "P3" },
  { id: "dc-12v", label: "12V DC", category: "Power", defaultColor: "#f87171", lineStyle: "dashed", prefix: "12V" },
  { id: "dc-24v", label: "24V DC", category: "Power", defaultColor: "#fb7185", lineStyle: "dashed", prefix: "24V" },
  { id: "dc-48v", label: "48V DC / PoE Inj", category: "Power", defaultColor: "#fca5a5", lineStyle: "dashed", prefix: "48V" },
  { id: "ups-backup", label: "UPS Protected", category: "Power", defaultColor: "#f43f5e", lineStyle: "solid", prefix: "UPS" },
  { id: "usb-pd", label: "USB-PD Power", category: "Power", defaultColor: "#fda4af", lineStyle: "dotted", prefix: "PD" },
];

export const SIGNAL_MAP: Record<string, SignalTypeDef> = Object.fromEntries(
  SIGNAL_TYPES.map((s) => [s.id, s])
);

export const DEFAULT_SIGNAL_COLORS: Record<string, string> = Object.fromEntries(
  SIGNAL_TYPES.map((s) => [s.id, s.defaultColor])
);

const CORE_TEMPLATES: DeviceTemplate[] = [
  {
    id: "bmd-atem-constellation",
    brand: "Blackmagic Design",
    model: "ATEM Constellation 2M/E",
    category: "Switchers & Matrices",
    rackUnits: 2,
    powerWatts: 110,
    locationTag: "MAIN RACK",
    ports: [
      { id: "sdi-in-1", name: "SDI IN 1", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "sdi-in-2", name: "SDI IN 2", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "sdi-in-3", name: "SDI IN 3", direction: "in", signalId: "3g-sdi", connector: "BNC" },
      { id: "sdi-in-4", name: "SDI IN 4", direction: "in", signalId: "3g-sdi", connector: "BNC" },
      { id: "ref-in", name: "REF IN", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "ctrl-lan", name: "ATEM CTRL", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "pgm-out", name: "PGM OUT", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "mv-out", name: "MULTIVIEW", direction: "out", signalId: "3g-sdi", connector: "BNC" },
      { id: "aux-1", name: "AUX OUT 1", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "pwr-ac", name: "AC MAINS", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "extron-dxp-88",
    brand: "Extron",
    model: "DXP 88 HD 4K PLUS",
    category: "Switchers & Matrices",
    rackUnits: 1,
    powerWatts: 48,
    locationTag: "MAIN RACK",
    ports: [
      { id: "hdmi-in-1", name: "HDMI IN 1", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "hdmi-in-2", name: "HDMI IN 2", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "hdmi-in-3", name: "HDMI IN 3", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "lan", name: "LAN CTRL", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "rs232", name: "RS-232", direction: "bi", signalId: "rs232", connector: "Terminal" },
      { id: "hdmi-out-1", name: "HDMI OUT 1", direction: "out", signalId: "hdmi-20", connector: "HDMI" },
      { id: "hdmi-out-2", name: "HDMI OUT 2", direction: "out", signalId: "hdmi-20", connector: "HDMI" },
      { id: "audio-out", name: "DE-EMB AUD", direction: "out", signalId: "analog-line", connector: "Terminal" },
      { id: "pwr", name: "AC IN", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "crestron-dm-nvx-363",
    brand: "Crestron",
    model: "DM-NVX-363 Enc/Dec",
    category: "Switchers & Matrices",
    rackUnits: 1,
    powerWatts: 22,
    locationTag: "AV OVER IP",
    ports: [
      { id: "hdmi-in-1", name: "HDMI IN 1", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "hdmi-in-2", name: "HDMI IN 2", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "eth-poe", name: "1GbE PoE+", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
      { id: "dante-eth", name: "AES67/DANTE", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "hdmi-out", name: "HDMI OUT", direction: "out", signalId: "hdmi-20", connector: "HDMI" },
      { id: "com", name: "COM RS-232", direction: "bi", signalId: "rs232", connector: "Terminal" },
    ],
  },
  {
    id: "ross-ultrix-fr2",
    brand: "Ross Video",
    model: "Ultrix FR2 Router",
    category: "Switchers & Matrices",
    rackUnits: 2,
    powerWatts: 180,
    locationTag: "CORE RACK",
    ports: [
      { id: "sdi-1", name: "SDI 1", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "sdi-2", name: "SDI 2", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "sfp-1", name: "SFP+ 2110", direction: "bi", signalId: "st2110-v", connector: "SFP+" },
      { id: "madi", name: "MADI I/O", direction: "bi", signalId: "madi-coax", connector: "BNC" },
      { id: "ref", name: "GENLOCK", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "sdi-out-1", name: "SDI OUT 1", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "sdi-out-2", name: "SDI OUT 2", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "pwr", name: "UPS AC", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "qsc-core-110f",
    brand: "QSC",
    model: "Q-SYS Core 110f v2",
    category: "Audio & DSP",
    rackUnits: 1,
    powerWatts: 60,
    locationTag: "MAIN RACK",
    ports: [
      { id: "mic-1", name: "MIC/LINE 1", direction: "in", signalId: "analog-mic", connector: "Terminal" },
      { id: "mic-2", name: "MIC/LINE 2", direction: "in", signalId: "analog-mic", connector: "Terminal" },
      { id: "qlan-a", name: "LAN A (Q-LAN)", direction: "bi", signalId: "qsys-qlan", connector: "RJ45" },
      { id: "dante-b", name: "LAN B (DANTE)", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "rs232", name: "RS-232", direction: "bi", signalId: "rs232", connector: "DB9" },
      { id: "line-out-1", name: "LINE OUT 1-2", direction: "out", signalId: "analog-line", connector: "Terminal" },
      { id: "usb-b", name: "USB AUDIO", direction: "bi", signalId: "usb-audio", connector: "USB-B" },
      { id: "pwr", name: "AC MAINS", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "biamp-tesira-fortex",
    brand: "Biamp",
    model: "TesiraFORTÉ X 400",
    category: "Audio & DSP",
    rackUnits: 1,
    powerWatts: 35,
    locationTag: "CREDENZA",
    ports: [
      { id: "poe-1", name: "PoE+ CTRL/AVB", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
      { id: "dante-1", name: "DANTE PRI", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "usb", name: "USB-C HOST", direction: "bi", signalId: "usb-audio", connector: "USB-C" },
      { id: "line-out", name: "BAL OUT 1-2", direction: "out", signalId: "analog-line", connector: "Terminal" },
    ],
  },
  {
    id: "behringer-x32-rack",
    brand: "Behringer",
    model: "X32 RACK Digital Mixer",
    category: "Audio & DSP",
    rackUnits: 3,
    powerWatts: 120,
    locationTag: "STAGE RACK",
    ports: [
      { id: "xlr-in-1", name: "XLR IN 1-8", direction: "in", signalId: "analog-mic", connector: "XLR" },
      { id: "dante-card", name: "X-DANTE PRI", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "aes50-a", name: "AES50-A", direction: "bi", signalId: "aes67", connector: "RJ45" },
      { id: "eth-ctrl", name: "REMOTE LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "xlr-out", name: "MAIN L/R OUT", direction: "out", signalId: "analog-line", connector: "XLR" },
      { id: "pwr", name: "AC IN", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "yamaha-rivage-pm3",
    brand: "Yamaha",
    model: "CL5 / Rio3224-D2 Stagebox",
    category: "Audio & DSP",
    rackUnits: 5,
    powerWatts: 110,
    locationTag: "STAGE LEFT",
    ports: [
      { id: "mic-16", name: "MIC IN 1-32", direction: "in", signalId: "analog-mic", connector: "XLR" },
      { id: "dante-pri", name: "DANTE PRI", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "dante-sec", name: "DANTE SEC", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "wc-in", name: "WORD CLOCK", direction: "in", signalId: "wordclock", connector: "BNC" },
      { id: "aes-out", name: "AES/EBU OUT", direction: "out", signalId: "aes-ebu", connector: "XLR" },
      { id: "pwr", name: "DUAL AC", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "shure-mxa920",
    brand: "Shure",
    model: "MXA920 Ceiling Array Mic",
    category: "Microphones & Wireless",
    rackUnits: 0,
    powerWatts: 14,
    locationTag: "CEILING",
    ports: [
      { id: "dante-poe", name: "DANTE / PoE+", direction: "out", signalId: "dante", connector: "RJ45" },
      { id: "poe-pwr", name: "PoE+ POWER", direction: "in", signalId: "poe-plus", connector: "RJ45" },
    ],
  },
  {
    id: "shure-ulxd4q",
    brand: "Shure",
    model: "ULXD4Q Quad Receiver",
    category: "Microphones & Wireless",
    rackUnits: 1,
    powerWatts: 32,
    locationTag: "MAIN RACK",
    ports: [
      { id: "rf-a", name: "RF ANT A", direction: "in", signalId: "rf-ant", connector: "BNC" },
      { id: "rf-b", name: "RF ANT B", direction: "in", signalId: "rf-ant", connector: "BNC" },
      { id: "dante-pri", name: "DANTE PRI", direction: "out", signalId: "dante", connector: "RJ45" },
      { id: "ctrl", name: "CTRL LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "pwr", name: "AC IN", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "qsc-spa4-60",
    brand: "QSC",
    model: "CX-Q 4K4 Network Amp",
    category: "Amplifiers & Speakers",
    rackUnits: 2,
    powerWatts: 450,
    locationTag: "MAIN RACK",
    ports: [
      { id: "qlan-in", name: "Q-LAN / AES67", direction: "in", signalId: "qsys-qlan", connector: "RJ45" },
      { id: "line-in", name: "MIC/LINE IN", direction: "in", signalId: "analog-line", connector: "Terminal" },
      { id: "spk-1", name: "CH1-2 SPK OUT", direction: "out", signalId: "speaker-hi", connector: "Terminal" },
      { id: "spk-2", name: "CH3-4 SPK OUT", direction: "out", signalId: "speaker-lo", connector: "Terminal" },
      { id: "pwr", name: "AC 20A", direction: "in", signalId: "ac-20a", connector: "IEC" },
    ],
  },
  {
    id: "qsc-ad-c6t",
    brand: "QSC",
    model: "AD-C6T Ceiling Speaker Pair",
    category: "Amplifiers & Speakers",
    rackUnits: 0,
    powerWatts: 0,
    locationTag: "CEILING",
    ports: [{ id: "spk-in", name: "70V/100V IN", direction: "in", signalId: "speaker-hi", connector: "Terminal" }],
  },
  {
    id: "l-acoustics-x8",
    brand: "L-Acoustics",
    model: "X8 Coaxial Main Speaker",
    category: "Amplifiers & Speakers",
    rackUnits: 0,
    powerWatts: 0,
    locationTag: "STAGE FOH",
    ports: [{ id: "nl4-in", name: "NL4 SPK IN", direction: "in", signalId: "speaker-lo", connector: "speakON" }],
  },
  {
    id: "sony-brc-am7",
    brand: "Sony",
    model: "BRC-AM7 4K PTZ Camera",
    category: "Cameras & Sources",
    rackUnits: 0,
    powerWatts: 28,
    locationTag: "STAGE WALL",
    ports: [
      { id: "sdi-out", name: "12G-SDI OUT", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "hdmi-out", name: "HDMI OUT", direction: "out", signalId: "hdmi-20", connector: "HDMI" },
      { id: "poe-ndi", name: "PoE++ / NDI", direction: "bi", signalId: "ndi-hx", connector: "RJ45" },
      { id: "genlock", name: "GENLOCK IN", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "visca", name: "RS-422 VISCA", direction: "bi", signalId: "rs422", connector: "RJ45" },
    ],
  },
  {
    id: "panasonic-ue160",
    brand: "Panasonic",
    model: "AW-UE160 4K PTZ",
    category: "Cameras & Sources",
    rackUnits: 0,
    powerWatts: 34,
    locationTag: "FOH BALCONY",
    ports: [
      { id: "sdi-12g", name: "12G-SDI OUT", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "sfp-2110", name: "SFP+ 2110", direction: "out", signalId: "st2110-v", connector: "SFP+" },
      { id: "genlock", name: "GENLOCK", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "poe", name: "PoE++ CTRL", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
    ],
  },
  {
    id: "brightsign-xt1145",
    brand: "BrightSign",
    model: "XT1145 Media Player",
    category: "Cameras & Sources",
    rackUnits: 1,
    powerWatts: 18,
    locationTag: "MAIN RACK",
    ports: [
      { id: "hdmi-out", name: "HDMI 2.1 OUT", direction: "out", signalId: "hdmi-21", connector: "HDMI" },
      { id: "lan", name: "PoE+ LAN", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
      { id: "gpio", name: "GPIO TRIG", direction: "bi", signalId: "gpio", connector: "DB9" },
    ],
  },
  {
    id: "sony-fw-85bz40l",
    brand: "Sony",
    model: "BRAVIA 85\" 4K Display",
    category: "Displays & LED",
    rackUnits: 0,
    powerWatts: 220,
    locationTag: "MAIN WALL",
    ports: [
      { id: "hdmi-1", name: "HDMI IN 1", direction: "in", signalId: "hdmi-21", connector: "HDMI" },
      { id: "hdmi-2", name: "HDMI IN 2", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "lan", name: "IP CTRL", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "rs232", name: "RS-232", direction: "bi", signalId: "rs232", connector: "3.5mm" },
      { id: "pwr", name: "AC MAINS", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "barco-udm-4k22",
    brand: "Barco",
    model: "UDM-4K22 Laser Projector",
    category: "Displays & LED",
    rackUnits: 0,
    powerWatts: 1350,
    locationTag: "CEILING RIG",
    ports: [
      { id: "sdi-in", name: "12G-SDI IN", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "dp-in", name: "DP 1.2 IN", direction: "in", signalId: "displayport", connector: "DisplayPort" },
      { id: "hdbt-in", name: "HDBaseT IN", direction: "in", signalId: "hdbaset", connector: "RJ45" },
      { id: "lan", name: "PULSE LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "pwr", name: "AC 20A", direction: "in", signalId: "ac-20a", connector: "PowerCON" },
    ],
  },
  {
    id: "novastar-mx40-pro",
    brand: "NovaStar",
    model: "MX40 Pro LED Controller",
    category: "Displays & LED",
    rackUnits: 2,
    powerWatts: 140,
    locationTag: "MAIN RACK",
    ports: [
      { id: "hdmi-in", name: "HDMI 2.0 IN", direction: "in", signalId: "hdmi-20", connector: "HDMI" },
      { id: "sdi-in", name: "12G-SDI IN", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "genlock", name: "GENLOCK IN", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "ctrl", name: "CTRL LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "led-1", name: "LED OUT 1-10", direction: "out", signalId: "led-data", connector: "RJ45" },
      { id: "led-2", name: "OPT FIBER 1", direction: "out", signalId: "fiber-video", connector: "OPT" },
      { id: "pwr", name: "AC MAINS", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "netgear-m4300-24x",
    brand: "NETGEAR AV",
    model: "M4300-24X24F AV Switch",
    category: "Network & IT",
    rackUnits: 1,
    powerWatts: 145,
    locationTag: "CORE RACK",
    ports: [
      { id: "p1", name: "PORT 1-8 PoE+", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
      { id: "p2", name: "PORT 9-16 10G", direction: "bi", signalId: "eth-10g", connector: "RJ45" },
      { id: "dante-vlan", name: "VLAN 10 DANTE", direction: "bi", signalId: "dante", connector: "RJ45" },
      { id: "ndi-vlan", name: "VLAN 20 VIDEO", direction: "bi", signalId: "ndi-hb", connector: "RJ45" },
      { id: "sfp1", name: "SFP+ UPLINK", direction: "bi", signalId: "sfp-10g", connector: "SFP+" },
      { id: "ptp", name: "PTP v2 BOUNDARY", direction: "out", signalId: "ptp-v2", connector: "RJ45" },
      { id: "pwr", name: "AC MAINS", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "cisco-c9300-48p",
    brand: "Cisco",
    model: "Catalyst 9300-48U PoE+",
    category: "Network & IT",
    rackUnits: 1,
    powerWatts: 280,
    locationTag: "CORE RACK",
    ports: [
      { id: "lan-1", name: "LAN 1-24 1GbE", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "poe-1", name: "UPOE 25-48", direction: "bi", signalId: "poe-plus", connector: "RJ45" },
      { id: "sfp-up", name: "10G SFP+ TRUNK", direction: "bi", signalId: "sfp-10g", connector: "SFP+" },
      { id: "mgmt", name: "MGMT PORT", direction: "bi", signalId: "mgmt-lan", connector: "RJ45" },
      { id: "pwr", name: "UPS AC", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "crestron-cp4n",
    brand: "Crestron",
    model: "CP4N Control Processor",
    category: "Control & Lighting",
    rackUnits: 1,
    powerWatts: 24,
    locationTag: "MAIN RACK",
    ports: [
      { id: "lan", name: "LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "ctrl-sub", name: "CONTROL SUBNET", direction: "bi", signalId: "av-vlan", connector: "RJ45" },
      { id: "com-1", name: "COM 1 RS-232", direction: "bi", signalId: "rs232", connector: "Terminal" },
      { id: "ir-1", name: "IR / SERIAL 1-8", direction: "out", signalId: "ir-ctrl", connector: "Terminal" },
      { id: "relay", name: "RELAY 1-8", direction: "out", signalId: "gpio", connector: "Terminal" },
      { id: "cresnet", name: "CRESNET", direction: "bi", signalId: "crestron-cresnet", connector: "Terminal" },
      { id: "pwr", name: "24V DC", direction: "in", signalId: "dc-24v", connector: "Terminal" },
    ],
  },
  {
    id: "crestron-tsw-1070",
    brand: "Crestron",
    model: "TSW-1070 10\" Touch Panel",
    category: "Control & Lighting",
    rackUnits: 0,
    powerWatts: 13,
    locationTag: "TABLE / WALL",
    ports: [{ id: "poe", name: "PoE+ CTRL", direction: "bi", signalId: "poe-plus", connector: "RJ45" }],
  },
  {
    id: "etc-ion-xe",
    brand: "ETC",
    model: "Ion Xe 20 Lighting Console",
    category: "Control & Lighting",
    rackUnits: 0,
    powerWatts: 95,
    locationTag: "FOH DESK",
    ports: [
      { id: "dmx-1", name: "DMX OUT 1", direction: "out", signalId: "dmx512", connector: "XLR-5" },
      { id: "sacn", name: "sACN / Art-Net", direction: "out", signalId: "sacn-artnet", connector: "RJ45" },
      { id: "dp-out", name: "MON DP OUT", direction: "out", signalId: "displayport", connector: "DisplayPort" },
      { id: "ltc", name: "LTC TIMECODE", direction: "in", signalId: "ltc-timecode", connector: "XLR" },
      { id: "pwr", name: "AC MAINS", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "dali-gateway-pro",
    brand: "Pharos / Lutron",
    model: "DALI-2 Lighting Gateway",
    category: "Control & Lighting",
    rackUnits: 1,
    powerWatts: 16,
    locationTag: "MAIN RACK",
    ports: [
      { id: "lan", name: "sACN / LAN", direction: "in", signalId: "sacn-artnet", connector: "RJ45" },
      { id: "dali-1", name: "DALI BUS A", direction: "out", signalId: "dali2", connector: "Terminal" },
      { id: "dali-2", name: "DALI BUS B", direction: "out", signalId: "dali2", connector: "Terminal" },
      { id: "pwr", name: "AC IN", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "aja-fs-hdr",
    brand: "AJA",
    model: "FS-HDR Frame Sync & Converter",
    category: "Converters & Sync",
    rackUnits: 1,
    powerWatts: 70,
    locationTag: "MAIN RACK",
    ports: [
      { id: "sdi-in", name: "12G-SDI IN", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "ref-in", name: "REF GENLOCK", direction: "in", signalId: "genlock", connector: "BNC" },
      { id: "sdi-out", name: "12G-SDI OUT", direction: "out", signalId: "12g-sdi", connector: "BNC" },
      { id: "lan", name: "CTRL LAN", direction: "bi", signalId: "eth-1g", connector: "RJ45" },
      { id: "pwr", name: "UPS AC", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "bmd-sync-gen",
    brand: "Blackmagic Design",
    model: "Sync Generator + SPG",
    category: "Converters & Sync",
    rackUnits: 1,
    powerWatts: 18,
    locationTag: "CORE RACK",
    ports: [
      { id: "gl-1", name: "TRI-LEVEL 1", direction: "out", signalId: "genlock", connector: "BNC" },
      { id: "gl-2", name: "TRI-LEVEL 2", direction: "out", signalId: "genlock", connector: "BNC" },
      { id: "wc-1", name: "WORD CLOCK", direction: "out", signalId: "wordclock", connector: "BNC" },
      { id: "ltc-1", name: "LTC OUT", direction: "out", signalId: "ltc-timecode", connector: "BNC" },
      { id: "pwr", name: "UPS AC", direction: "in", signalId: "ups-backup", connector: "IEC" },
    ],
  },
  {
    id: "bmd-hyperdeck-4k",
    brand: "Blackmagic Design",
    model: "HyperDeck Studio 4K Pro",
    category: "Recording & Streaming",
    rackUnits: 1,
    powerWatts: 60,
    locationTag: "MAIN RACK",
    ports: [
      { id: "sdi-in", name: "12G-SDI IN", direction: "in", signalId: "12g-sdi", connector: "BNC" },
      { id: "ltc-in", name: "TC IN", direction: "in", signalId: "ltc-timecode", connector: "XLR" },
      { id: "lan-10g", name: "10GbE NAS", direction: "bi", signalId: "eth-10g", connector: "RJ45" },
      { id: "sdi-out", name: "SDI MON OUT", direction: "out", signalId: "3g-sdi", connector: "BNC" },
      { id: "pwr", name: "AC IN", direction: "in", signalId: "ac-mains", connector: "IEC" },
    ],
  },
  {
    id: "furman-cn2400s",
    brand: "Furman",
    model: "CN-2400S Smart Sequencer PDU",
    category: "Power & Distribution",
    rackUnits: 1,
    powerWatts: 12,
    locationTag: "MAIN RACK",
    ports: [
      { id: "in-20a", name: "20A MAINS IN", direction: "in", signalId: "ac-20a", connector: "L5-20P" },
      { id: "lan", name: "BlueBOLT LAN", direction: "bi", signalId: "mgmt-lan", connector: "RJ45" },
      { id: "out-1", name: "BANK A AC", direction: "out", signalId: "ac-mains", connector: "NEMA" },
      { id: "out-2", name: "BANK B AC", direction: "out", signalId: "ac-mains", connector: "NEMA" },
      { id: "out-3", name: "BANK C AC", direction: "out", signalId: "ac-mains", connector: "NEMA" },
    ],
  },
  {
    id: "apc-srt2200",
    brand: "APC",
    model: "Smart-UPS SRT 2200VA RM",
    category: "Power & Distribution",
    rackUnits: 2,
    powerWatts: 40,
    locationTag: "CORE RACK",
    ports: [
      { id: "in-20a", name: "20A INPUT", direction: "in", signalId: "ac-20a", connector: "NEMA" },
      { id: "lan", name: "SNMP LAN", direction: "bi", signalId: "mgmt-lan", connector: "RJ45" },
      { id: "ups-1", name: "UPS OUT 1", direction: "out", signalId: "ups-backup", connector: "IEC" },
      { id: "ups-2", name: "UPS OUT 2", direction: "out", signalId: "ups-backup", connector: "IEC" },
      { id: "ups-3", name: "UPS OUT 3", direction: "out", signalId: "ups-backup", connector: "IEC" },
    ],
  },
];

export const DEVICE_TEMPLATES: DeviceTemplate[] = [...CORE_TEMPLATES, ...EXTRA_DEVICE_TEMPLATES];

export const DEVICE_CATEGORIES: string[] = Array.from(
  new Set(DEVICE_TEMPLATES.map((d) => d.category))
);

export const SYSTEM_TEMPLATES: SystemTemplateMeta[] = [
  { id: "demo-production", title: "Production Control Room + Stage", subtitle: "ATEM 2M/E, Q-SYS Core 110f, NETGEAR AV, Sony PTZ & Barco 4K", badge: "Default" },
  { id: "boardroom-mtr", title: "Corporate Boardroom / Teams Room", subtitle: "Biamp TesiraFORTÉ, Shure MXA920, ClickShare CX-50, Sony 85\" & Crestron", badge: "AV/UC" },
  { id: "live-dante-stage", title: "Live Concert / Dante Stage & FOH", subtitle: "Allen & Heath SQ-6 + CDM48, Shure AD4Q, L-Acoustics LA4X & Clear-Com", badge: "Live Audio" },
  { id: "broadcast-control", title: "Broadcast Truck / Studio Control", subtitle: "Ross Ultrix FR2, URSA Fiber CCU, Evertz SPG, HyperDeck 4K & Riedel", badge: "Broadcast" },
  { id: "worship-av-lighting", title: "House of Worship AV + Lighting", subtitle: "NovaStar MX40 Pro LED Wall, Panasonic PTZ, X32 Rack & ETC Ion Xe", badge: "HOW" },
  { id: "lecture-capture", title: "Higher-Ed Lecture Hall & Streaming", subtitle: "Extron IN1808, Epiphan Pearl-2, Epson 20K Laser & Q-SYS Core 8 Flex", badge: "Edu" },
];

export const DEFAULT_SHOW_INFO: ShowInfo = {
  showProject: "BuildGrid Broadcast & AV Production",
  venueLocation: "Studio A — Main Control & Stage",
  designer: "AviT Systems Engineering",
  engineer: "Alex H. / Priya K.",
  date: "2026-11-28",
  drawingTitle: "AV Signal Flow & Rack Infrastructure",
  revision: "Rev 1.2",
  scale: "NTS (Schematic)",
  customFields: [
    { id: "cf-1", label: "Standard", value: "SMPTE ST 2110 / Dante AES67" },
    { id: "cf-2", label: "VLANs", value: "VLAN 10 (Dante), VLAN 20 (Video)" },
  ],
};

export const DEFAULT_VIEW_OPTIONS: ViewOptions = {
  hideUnconnectedPorts: false,
  showIoCounts: true,
  showLineJumps: true,
  showCableIds: true,
  showCustomLabels: true,
  showCableLengths: true,
  cableIdPosition: "center",
  showAdapters: true,
  showRackFaceplates: true,
  showMinimap: true,
  autoRouteEdges: true,
  debugEdges: false,
  showOwnedOnly: false,
  printView: false,
  darkCanvas: true,
  hiddenSignals: {},
  pinnedSignals: {},
  signalLineStyles: {},
};

export const DEFAULT_PREFERENCES: SchematicPreferences = {
  lengthUnit: "ft",
  snapToGrid: true,
  gridSize: 20,
  portCompatibility: "warn",
  cableIdDigits: 3,
};

export function checkSignalCompatibility(srcSignalId: string, tgtSignalId: string): {
  ok: boolean;
  reason?: string;
} {
  if (srcSignalId === tgtSignalId) return { ok: true };
  const sCat = SIGNAL_MAP[srcSignalId]?.category;
  const tCat = SIGNAL_MAP[tgtSignalId]?.category;
  if (!sCat || !tCat) return { ok: true };

  if ((sCat === "Power" && tCat !== "Power") || (tCat === "Power" && sCat !== "Power")) {
    return { ok: false, reason: `Incompatible signal categories: ${SIGNAL_MAP[srcSignalId].label} ↔ ${SIGNAL_MAP[tgtSignalId].label}` };
  }
  if ((srcSignalId.startsWith("speaker-") && tCat === "Video") || (tgtSignalId.startsWith("speaker-") && sCat === "Video")) {
    return { ok: false, reason: `Speaker output cannot feed ${SIGNAL_MAP[tgtSignalId].label}` };
  }
  return { ok: true };
}

function nodeFromTpl(
  id: string,
  tplId: string,
  x: number,
  y: number,
  labelOverride?: string,
  accentOverride?: string,
  ip?: string
): Node<SchematicNodeData> {
  const tpl = DEVICE_TEMPLATES.find((d) => d.id === tplId) || DEVICE_TEMPLATES[0];
  const firstSig = tpl.ports[0]?.signalId || "eth-1g";
  return {
    id,
    type: "deviceNode",
    position: { x, y },
    data: {
      kind: "device",
      templateId: tpl.id,
      label: labelOverride || tpl.model,
      brand: tpl.brand,
      model: tpl.model,
      category: tpl.category,
      locationTag: tpl.locationTag,
      rackUnits: tpl.rackUnits,
      powerWatts: tpl.powerWatts,
      ipAddress: ip,
      owned: true,
      accentColor: accentOverride || SIGNAL_MAP[firstSig]?.defaultColor || "#38bdf8",
      ports: tpl.ports.map((p) => ({ ...p })),
    },
  };
}

function makeWire(
  id: string,
  source: string,
  srcPortIdx: number,
  target: string,
  tgtPortIdx: number,
  cableId: string,
  signalId: string,
  label: string,
  lengthFt = 25,
  adapterNote?: string
): Edge<SchematicEdgeData> {
  return {
    id,
    type: "routedWire",
    source,
    sourceHandle: `${source}-p${srcPortIdx}`,
    target,
    targetHandle: `${target}-p${tgtPortIdx}`,
    data: { cableId, signalId, label, lengthFt, adapterNote },
  };
}

export function buildSystemTemplate(templateId: string): {
  title: string;
  nodes: Node<SchematicNodeData>[];
  edges: Edge<SchematicEdgeData>[];
  racks: RackDefinition[];
  patchBays: PatchBayDefinition[];
} {
  if (templateId === "boardroom-mtr") {
    const nodes: Node<SchematicNodeData>[] = [
      {
        id: "rm-board",
        type: "roomNode",
        position: { x: 40, y: 40 },
        style: { width: 1180, height: 600, zIndex: -1 },
        data: { kind: "room", label: "EXECUTIVE BOARDROOM — TEAMS MTR", roomWidth: 1180, roomHeight: 600, accentColor: "#38bdf8" },
      },
      nodeFromTpl("d-mxa", "shure-mxa920", 80, 90, "Ceiling Array Mic", "#34d399", "10.10.2.10"),
      nodeFromTpl("d-cx50", "barco-clickshare-cx50", 80, 320, "ClickShare CX-50", "#22d3ee", "10.20.2.11"),
      nodeFromTpl("d-biamp", "biamp-tesira-fortex", 450, 90, "TesiraFORTÉ X 400", "#10b981", "10.10.2.20"),
      nodeFromTpl("d-sw", "netgear-m4250-26g4f", 450, 320, "M4250 AV PoE++ Sw", "#818cf8", "10.20.0.2"),
      nodeFromTpl("d-cp4n", "crestron-cp4n", 830, 90, "Crestron CP4N Ctrl", "#fb923c", "10.30.0.5"),
      nodeFromTpl("d-disp", "sony-fw-85bz40l", 830, 320, "BRAVIA 85\" Display", "#06b6d4", "10.20.2.50"),
    ];
    const edges: Edge<SchematicEdgeData>[] = [
      { id: "be-1", type: "routedWire", source: "d-mxa", sourceHandle: "dante-poe", target: "d-biamp", targetHandle: "dante-1", data: { cableId: "D-001", signalId: "dante", label: "MIC DANTE", lengthFt: 35 } },
      { id: "be-2", type: "routedWire", source: "d-cx50", sourceHandle: "barco-clickshare-cx50-p3", target: "d-disp", targetHandle: "hdmi-1", data: { cableId: "H-001", signalId: "hdmi-20", label: "BYOM 4K", lengthFt: 25 } },
      { id: "be-3", type: "routedWire", source: "d-biamp", sourceHandle: "poe-1", target: "d-sw", targetHandle: "netgear-m4250-26g4f-p1", data: { cableId: "POE-001", signalId: "poe-plus", label: "DSP AVB/PoE", lengthFt: 10 } },
      { id: "be-4", type: "routedWire", source: "d-cp4n", sourceHandle: "lan", target: "d-sw", targetHandle: "netgear-m4250-26g4f-p1", data: { cableId: "E-001", signalId: "eth-1g", label: "CTRL LAN", lengthFt: 10 } },
      { id: "be-5", type: "routedWire", source: "d-cp4n", sourceHandle: "com-1", target: "d-disp", targetHandle: "rs232", data: { cableId: "C-001", signalId: "rs232", label: "DISP POWER", lengthFt: 25, adapterNote: "Phoenix → 3.5mm" } },
    ];
    return { title: "Corporate Boardroom / Teams Room", nodes, edges, racks: createDemoSchematicGraph().racks, patchBays: createDemoSchematicGraph().patchBays };
  }

  if (templateId === "live-dante-stage") {
    const nodes: Node<SchematicNodeData>[] = [
      { id: "rm-stage", type: "roomNode", position: { x: 40, y: 40 }, style: { width: 520, height: 560, zIndex: -1 }, data: { kind: "room", label: "STAGE & RF RACK", roomWidth: 520, roomHeight: 560, accentColor: "#34d399" } },
      { id: "rm-foh", type: "roomNode", position: { x: 620, y: 40 }, style: { width: 560, height: 560, zIndex: -1 }, data: { kind: "room", label: "FOH MIX & PA RACK", roomWidth: 560, roomHeight: 560, accentColor: "#f59e0b" } },
      nodeFromTpl("d-ad4q", "shure-ad4q", 80, 95, "Axient Digital AD4Q", "#f472b6", "10.10.5.11"),
      nodeFromTpl("d-cdm", "allenheath-dlive-cdm48", 80, 340, "dLive CDM48 MixRack", "#34d399", "10.10.5.20"),
      nodeFromTpl("d-sq6", "allenheath-sq6", 660, 95, "FOH Console SQ-6", "#10b981", "10.10.5.30"),
      nodeFromTpl("d-lum", "luminex-gigacore-16i", 660, 340, "Luminex GigaCore 16i", "#818cf8", "10.10.0.1"),
      nodeFromTpl("d-la4x", "l-acoustics-la4x", 920, 340, "L-Acoustics LA4X", "#f59e0b", "10.10.5.40"),
    ];
    const edges: Edge<SchematicEdgeData>[] = [
      makeWire("le-1", "d-ad4q", 2, "d-lum", 2, "D-001", "dante", "RF DANTE", 15),
      makeWire("le-2", "d-cdm", 3, "d-lum", 2, "D-002", "dante", "STAGEBOX DANTE", 120),
      makeWire("le-3", "d-sq6", 3, "d-lum", 2, "D-003", "dante", "FOH DANTE", 12),
      makeWire("le-4", "d-sq6", 5, "d-la4x", 2, "A-001", "analog-line", "PA L/R FEED", 10),
    ];
    return { title: "Live Concert / Dante Stage & FOH", nodes, edges, racks: createDemoSchematicGraph().racks, patchBays: createDemoSchematicGraph().patchBays };
  }

  if (templateId === "broadcast-control") {
    const nodes: Node<SchematicNodeData>[] = [
      nodeFromTpl("d-ursa", "bmd-ursa-broadcast-g2", 60, 80, "Studio Cam 1 (URSA G2)", "#38bdf8"),
      nodeFromTpl("d-ccu", "bmd-camera-fiber-conv", 430, 80, "Studio Fiber CCU", "#f0abfc", "10.20.3.10"),
      nodeFromTpl("d-ultrix", "ross-ultrix-fr2", 800, 80, "Ross Ultrix FR2 Core", "#0ea5e9", "10.20.3.1"),
      nodeFromTpl("d-spg", "evertz-5700msc", 430, 360, "Evertz 5700MSC SPG", "#facc15", "10.20.3.5"),
      nodeFromTpl("d-hd", "bmd-hyperdeck-4k", 800, 360, "HyperDeck 4K Pro", "#6366f1", "10.20.3.30"),
    ];
    const edges: Edge<SchematicEdgeData>[] = [
      makeWire("br-1", "d-ursa", 1, "d-ccu", 1, "FV-001", "fiber-video", "SMPTE FIBER", 250),
      makeWire("br-2", "d-ccu", 6, "d-ultrix", 1, "V-001", "12g-sdi", "CAM 1 12G", 10),
      makeWire("br-3", "d-spg", 2, "d-ultrix", 5, "GL-001", "genlock", "TRI-LEVEL REF", 8),
      makeWire("br-4", "d-ultrix", 6, "d-hd", 1, "V-002", "12g-sdi", "PGM REC", 10),
    ];
    return { title: "Broadcast Studio & Replay", nodes, edges, racks: createDemoSchematicGraph().racks, patchBays: createDemoSchematicGraph().patchBays };
  }

  if (templateId === "worship-av-lighting") {
    const nodes: Node<SchematicNodeData>[] = [
      nodeFromTpl("d-cam", "panasonic-ue160", 60, 80, "Sanctuary PTZ", "#38bdf8", "10.20.1.50"),
      nodeFromTpl("d-sw", "roland-v160hd", 420, 80, "Roland V-160HD", "#06b6d4", "10.20.1.10"),
      nodeFromTpl("d-nova", "novastar-mx40-pro", 800, 80, "NovaStar MX40 LED", "#c084fc", "10.20.1.80"),
      nodeFromTpl("d-ion", "etc-ion-xe", 420, 360, "ETC Ion Xe Lighting", "#ec4899", "10.40.1.10"),
      nodeFromTpl("d-dmx", "etc-response-mk2", 800, 360, "ETC Response DMX", "#f472b6", "10.40.1.20"),
    ];
    const edges: Edge<SchematicEdgeData>[] = [
      { id: "hw-1", type: "routedWire", source: "d-cam", sourceHandle: "sdi-12g", target: "d-sw", targetHandle: "roland-v160hd-p1", data: { cableId: "V-001", signalId: "3g-sdi", label: "PTZ CAM 1", lengthFt: 90, adapterNote: "12G → 3G" } },
      { id: "hw-2", type: "routedWire", source: "d-sw", sourceHandle: "roland-v160hd-p5", target: "d-nova", targetHandle: "sdi-in", data: { cableId: "V-002", signalId: "3g-sdi", label: "IMAG LED", lengthFt: 20 } },
      { id: "hw-3", type: "routedWire", source: "d-ion", sourceHandle: "sacn", target: "d-dmx", targetHandle: "etc-response-mk2-p1", data: { cableId: "SACN-001", signalId: "sacn-artnet", label: "UNIV 1-4", lengthFt: 65 } },
    ];
    return { title: "House of Worship AV + Lighting", nodes, edges, racks: createDemoSchematicGraph().racks, patchBays: createDemoSchematicGraph().patchBays };
  }

  if (templateId === "lecture-capture") {
    const nodes: Node<SchematicNodeData>[] = [
      nodeFromTpl("d-in1808", "extron-in1808", 80, 90, "Extron IN1808 Switcher", "#2dd4bf", "10.50.1.10"),
      nodeFromTpl("d-qsc8", "qsc-core-8-flex", 80, 340, "Q-SYS Core 8 Flex", "#34d399", "10.50.1.20"),
      nodeFromTpl("d-pearl", "epiphan-pearl-2", 480, 90, "Epiphan Pearl-2 Capture", "#38bdf8", "10.50.1.30"),
      nodeFromTpl("d-proj", "epson-eb-pu2220b", 480, 340, "Epson 20K Laser Proj", "#c084fc", "10.50.1.40"),
    ];
    const edges: Edge<SchematicEdgeData>[] = [
      makeWire("lc-1", "d-in1808", 6, "d-pearl", 3, "H-001", "hdmi-20", "LECTERN CONTENT", 15),
      makeWire("lc-2", "d-in1808", 7, "d-proj", 3, "HDBT-001", "hdbaset", "PROJECTOR FEED", 60),
      makeWire("lc-3", "d-qsc8", 5, "d-pearl", 3, "A-001", "analog-line", "PGM AUDIO REC", 12),
    ];
    return { title: "Higher-Ed Lecture Hall & Streaming", nodes, edges, racks: createDemoSchematicGraph().racks, patchBays: createDemoSchematicGraph().patchBays };
  }

  const demo = createDemoSchematicGraph();
  return { title: "BuildGrid Production Schematic", ...demo };
}

export function createDemoSchematicGraph(): {
  nodes: Node<SchematicNodeData>[];
  edges: Edge<SchematicEdgeData>[];
  racks: RackDefinition[];
  patchBays: PatchBayDefinition[];
} {
  const nodes: Node<SchematicNodeData>[] = [
    {
      id: "room-ctrl",
      type: "roomNode",
      position: { x: 40, y: 40 },
      style: { width: 780, height: 600, zIndex: -1 },
      data: {
        kind: "room",
        label: "MAIN CONTROL ROOM (RACK A)",
        roomWidth: 780,
        roomHeight: 600,
        accentColor: "#38bdf8",
      },
    },
    {
      id: "room-stage",
      type: "roomNode",
      position: { x: 880, y: 40 },
      style: { width: 420, height: 600, zIndex: -1 },
      data: {
        kind: "room",
        label: "STAGE / PRESENTATION HALL",
        roomWidth: 420,
        roomHeight: 600,
        accentColor: "#a855f7",
      },
    },
    nodeFromTpl("dev-cam", "sony-brc-am7", 920, 95, "Stage PTZ Camera 1", "#38bdf8"),
    nodeFromTpl("dev-atem", "bmd-atem-constellation", 85, 95, "ATEM 2M/E Production Switcher", "#0ea5e9", "10.20.1.15"),
    nodeFromTpl("dev-switch", "netgear-m4300-24x", 465, 95, "AV Core Switch (VLAN 10/20)", "#818cf8", "10.20.0.1"),
    nodeFromTpl("dev-qsc", "qsc-core-110f", 85, 390, "Q-SYS Core 110f DSP", "#34d399", "10.10.1.20"),
    {
      ...nodeFromTpl("dev-amp", "qsc-spa4-60", 465, 390, "CX-Q 4K4 Network Amp", "#f59e0b", "10.10.1.40"),
      data: { ...nodeFromTpl("dev-amp", "qsc-spa4-60", 465, 390, "CX-Q 4K4 Network Amp", "#f59e0b", "10.10.1.40").data, owned: false },
    },
    nodeFromTpl("dev-disp", "barco-udm-4k22", 920, 390, "Main Laser Projector", "#c084fc", "10.20.2.55"),
    {
      id: "note-1",
      type: "noteNode",
      position: { x: 925, y: 270 },
      data: {
        kind: "note",
        label: "Routing & Cable Note",
        noteText: "Keep 12G-SDI runs under 60m on Belden 1694A. Dante VLAN 10 primary on NETGEAR M4300.",
        noteColor: "#0ea5e9",
      },
    },
  ];

  const edges: Edge<SchematicEdgeData>[] = [
    {
      id: "e-cam-atem",
      type: "routedWire",
      source: "dev-cam",
      sourceHandle: "sdi-out",
      target: "dev-atem",
      targetHandle: "sdi-in-1",
      data: { cableId: "V-001", signalId: "12g-sdi", label: "CAM 1 PGM", lengthFt: 75, sourcePortName: "12G-SDI OUT", targetPortName: "SDI IN 1" },
    },
    {
      id: "e-atem-proj",
      type: "routedWire",
      source: "dev-atem",
      sourceHandle: "pgm-out",
      target: "dev-disp",
      targetHandle: "sdi-in",
      data: { cableId: "V-002", signalId: "12g-sdi", label: "PGM FEED", lengthFt: 85, sourcePortName: "PGM OUT", targetPortName: "12G-SDI IN" },
    },
    {
      id: "e-atem-sw",
      type: "routedWire",
      source: "dev-atem",
      sourceHandle: "ctrl-lan",
      target: "dev-switch",
      targetHandle: "p1",
      data: { cableId: "E-001", signalId: "eth-1g", label: "ATEM CTRL", lengthFt: 12, sourcePortName: "ATEM CTRL", targetPortName: "PORT 1-8 PoE+" },
    },
    {
      id: "e-cam-sw",
      type: "routedWire",
      source: "dev-cam",
      sourceHandle: "poe-ndi",
      target: "dev-switch",
      targetHandle: "ndi-vlan",
      data: { cableId: "NDI-001", signalId: "ndi-hx", label: "CAM NDI/PoE", lengthFt: 75, sourcePortName: "PoE++ / NDI", targetPortName: "VLAN 20 VIDEO" },
    },
    {
      id: "e-qsc-sw",
      type: "routedWire",
      source: "dev-qsc",
      sourceHandle: "dante-b",
      target: "dev-switch",
      targetHandle: "dante-vlan",
      data: { cableId: "D-001", signalId: "dante", label: "DANTE PRI", lengthFt: 10, sourcePortName: "LAN B (DANTE)", targetPortName: "VLAN 10 DANTE" },
    },
    {
      id: "e-qsc-amp",
      type: "routedWire",
      source: "dev-qsc",
      sourceHandle: "qlan-a",
      target: "dev-amp",
      targetHandle: "qlan-in",
      data: { cableId: "QL-001", signalId: "qsys-qlan", label: "Q-LAN AUDIO", lengthFt: 8, sourcePortName: "LAN A (Q-LAN)", targetPortName: "Q-LAN / AES67" },
    },
    {
      id: "e-disp-sw",
      type: "routedWire",
      source: "dev-switch",
      sourceHandle: "p1",
      target: "dev-disp",
      targetHandle: "lan",
      data: { cableId: "E-002", signalId: "eth-1g", label: "PULSE CTRL", lengthFt: 85, sourcePortName: "PORT 1-8 PoE+", targetPortName: "PULSE LAN" },
    },
  ];

  const racks: RackDefinition[] = [
    {
      id: "rack-main",
      pageId: "page-rack-1",
      name: "Rack A — Main Control (42U)",
      totalU: 42,
      placements: [
        { instanceId: "rp-1", nodeId: "dev-switch", label: "AV Core Switch (VLAN 10/20)", brand: "NETGEAR AV", model: "M4300-24X24F AV Switch", uStart: 38, uHeight: 1, powerWatts: 145, color: "#818cf8" },
        { instanceId: "rp-2", nodeId: "dev-atem", label: "ATEM 2M/E Production Switcher", brand: "Blackmagic Design", model: "ATEM Constellation 2M/E", uStart: 34, uHeight: 2, powerWatts: 110, color: "#0ea5e9" },
        { instanceId: "rp-3", nodeId: "dev-qsc", label: "Q-SYS Core 110f DSP", brand: "QSC", model: "Q-SYS Core 110f v2", uStart: 31, uHeight: 1, powerWatts: 60, color: "#34d399" },
        { instanceId: "rp-4", nodeId: "dev-amp", label: "CX-Q 4K4 Network Amp", brand: "QSC", model: "CX-Q 4K4 Network Amp", uStart: 22, uHeight: 2, powerWatts: 450, color: "#f59e0b" },
      ],
    },
  ];

  const patchBays: PatchBayDefinition[] = [
    {
      id: "pb-sdi-1",
      pageId: "page-patch-1",
      name: "Video Patch Bay A — 12G-SDI (24-Pt)",
      bays: 24,
      signalId: "12g-sdi",
      jacks: Array.from({ length: 24 }, (_, idx) => {
        if (idx === 0) return { index: 1, label: "CAM 1 -> ATEM IN 1", deviceLabel: "Stage PTZ Camera 1", portName: "12G-SDI OUT", cableId: "V-001", signalId: "12g-sdi", normalMode: "Half-Normal" };
        if (idx === 1) return { index: 2, label: "ATEM PGM -> PROJ", deviceLabel: "ATEM 2M/E Production Switcher", portName: "PGM OUT", cableId: "V-002", signalId: "12g-sdi", normalMode: "Half-Normal" };
        return { index: idx + 1, label: `SPARE SDI ${idx + 1}`, deviceLabel: "Unassigned", portName: "-", cableId: "", signalId: "12g-sdi", normalMode: "Thru" };
      }),
    },
  ];

  return { nodes, edges, racks, patchBays };
}
