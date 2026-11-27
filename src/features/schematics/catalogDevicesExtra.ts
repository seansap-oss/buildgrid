import type { DeviceTemplate, PortDef } from "./types";

type CompactSpec = [
  id: string,
  brand: string,
  model: string,
  category: string,
  rackUnits: number,
  powerWatts: number,
  locationTag: string,
  ports: Array<[name: string, direction: "in" | "out" | "bi", signalId: string, connector: string]>,
];

function expand(specs: CompactSpec[]): DeviceTemplate[] {
  return specs.map(([id, brand, model, category, rackUnits, powerWatts, locationTag, ports]) => ({
    id,
    brand,
    model,
    category,
    rackUnits,
    powerWatts,
    locationTag,
    ports: ports.map<PortDef>(([name, direction, signalId, connector], idx) => ({
      id: `${id}-p${idx + 1}`,
      name,
      direction,
      signalId,
      connector,
    })),
  }));
}

const EXTRA_SPECS: CompactSpec[] = [
  // ── Switchers & Matrices ──────────────────────────────────────────
  ["bmd-atem-mini-ext", "Blackmagic Design", "ATEM Mini Extreme ISO", "Switchers & Matrices", 0, 36, "DESK", [
    ["HDMI 1-4", "in", "hdmi-20", "HDMI"], ["HDMI 5-8", "in", "hdmi-20", "HDMI"], ["MIC 1-2", "in", "analog-mic", "3.5mm"],
    ["ETH STREAM", "bi", "eth-1g", "RJ45"], ["HDMI OUT 1", "out", "hdmi-20", "HDMI"], ["HDMI OUT 2", "out", "hdmi-20", "HDMI"],
    ["USB-C REC", "out", "usb-data", "USB-C"], ["12V DC", "in", "dc-12v", "Locking"],
  ]],
  ["bmd-atem-4me", "Blackmagic Design", "ATEM 4 M/E Constellation 4K", "Switchers & Matrices", 4, 240, "CORE RACK", [
    ["12G SDI 1-20", "in", "12g-sdi", "BNC"], ["12G SDI 21-40", "in", "12g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"],
    ["MADI IN", "in", "madi-coax", "BNC"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["PGM 1-4 OUT", "out", "12g-sdi", "BNC"],
    ["MV 1-4 OUT", "out", "12g-sdi", "BNC"], ["AUX 1-24", "out", "12g-sdi", "BNC"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["bmd-videohub-40", "Blackmagic Design", "Smart Videohub 40x40 12G", "Switchers & Matrices", 2, 75, "MAIN RACK", [
    ["SDI IN 1-20", "in", "12g-sdi", "BNC"], ["SDI IN 21-40", "in", "12g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"],
    ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["SDI OUT 1-20", "out", "12g-sdi", "BNC"], ["SDI OUT 21-40", "out", "12g-sdi", "BNC"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["extron-in1808", "Extron", "IN1808 Scaling Switcher", "Switchers & Matrices", 1, 55, "CRED RACK", [
    ["HDMI IN 1-4", "in", "hdmi-20", "HDMI"], ["DP IN 5", "in", "displayport", "DisplayPort"], ["DTP IN 6-7", "in", "hdbaset", "RJ45"],
    ["LAN", "bi", "eth-1g", "RJ45"], ["RS-232", "bi", "rs232", "Terminal"], ["HDMI OUT", "out", "hdmi-20", "HDMI"],
    ["DTP OUT", "out", "hdbaset", "RJ45"], ["BAL AUD OUT", "out", "analog-line", "Terminal"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["extron-xtp-1600", "Extron", "XTP II CrossPoint 1600", "Switchers & Matrices", 5, 220, "CORE RACK", [
    ["XTP IN 1-8", "in", "hdbaset", "RJ45"], ["HDMI IN 9-16", "in", "hdmi-20", "HDMI"], ["LAN CTRL", "bi", "eth-1g", "RJ45"],
    ["XTP OUT 1-8", "out", "hdbaset", "RJ45"], ["HDMI OUT 9-16", "out", "hdmi-20", "HDMI"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["crestron-hd-md4x2", "Crestron", "HD-MD4X2-4KZ-E Switcher", "Switchers & Matrices", 1, 24, "LECTERN", [
    ["HDMI IN 1-4", "in", "hdmi-20", "HDMI"], ["LAN PoE", "bi", "poe-plus", "RJ45"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"],
    ["ANALOG OUT", "out", "analog-line", "Terminal"],
  ]],
  ["kramer-vp440h2", "Kramer", "VP-440H2 4K60 Presentation Switcher", "Switchers & Matrices", 1, 30, "TABLE", [
    ["HDMI IN 1-4", "in", "hdmi-20", "HDMI"], ["MIC IN", "in", "analog-mic", "Terminal"], ["LAN", "bi", "eth-1g", "RJ45"],
    ["RS-232", "bi", "rs232", "Terminal"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["HDBT OUT", "out", "hdbaset", "RJ45"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["lightware-ubex-pro", "Lightware", "UBEX-PRO20-HDMI-F110", "Switchers & Matrices", 1, 28, "STAGE RACK", [
    ["HDMI IN 1-2", "in", "hdmi-20", "HDMI"], ["SFP+ 10G A", "bi", "sfp-10g", "SFP+"], ["SFP+ 10G B", "bi", "sfp-10g", "SFP+"],
    ["RS-232", "bi", "rs232", "Terminal"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["roland-v160hd", "Roland", "V-160HD Streaming Video Switcher", "Switchers & Matrices", 0, 48, "FOH DESK", [
    ["3G SDI 1-8", "in", "3g-sdi", "BNC"], ["HDMI IN 1-8", "in", "hdmi-20", "HDMI"], ["XLR IN 1-2", "in", "analog-mic", "XLR"],
    ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["SDI OUT 1-3", "out", "3g-sdi", "BNC"], ["HDMI OUT 1-3", "out", "hdmi-20", "HDMI"],
    ["USB-C STREAM", "out", "usb-data", "USB-C"], ["24V DC", "in", "dc-24v", "XLR-4"],
  ]],
  ["barco-e2-gen2", "Barco", "Event Master E2 Gen 2", "Switchers & Matrices", 4, 480, "FOH RACK", [
    ["12G SDI IN", "in", "12g-sdi", "BNC"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"],
    ["GENLOCK IN", "in", "genlock", "BNC"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["12G SDI OUT", "out", "12g-sdi", "BNC"],
    ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["atlona-ome-sw32", "Atlona", "AT-OME-SW32 4K/UHD Matrix", "Switchers & Matrices", 1, 32, "CRED RACK", [
    ["HDMI IN 1-2", "in", "hdmi-20", "HDMI"], ["USB-C IN", "in", "usb-c-video", "USB-C"], ["LAN", "bi", "eth-1g", "RJ45"],
    ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["HDBT OUT", "out", "hdbaset", "RJ45"], ["24V DC", "in", "dc-24v", "Terminal"],
  ]],
  ["ross-carbonite-ultra", "Ross Video", "Carbonite Ultra 24", "Switchers & Matrices", 2, 195, "CORE RACK", [
    ["12G SDI 1-12", "in", "12g-sdi", "BNC"], ["12G SDI 13-24", "in", "12g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"],
    ["TALLY / GPIO", "bi", "tally", "DB25"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["PGM / ME OUT", "out", "12g-sdi", "BNC"],
    ["MV OUT 1-2", "out", "12g-sdi", "BNC"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],

  // ── Video Converters, Fiber & Extenders ───────────────────────────
  ["bmd-updowncross", "Blackmagic Design", "UpDownCross HD Converter", "Converters & Sync", 0, 6, "STAGE", [
    ["SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["REF IN", "in", "blackburst", "BNC"],
    ["SDI OUT", "out", "3g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["bmd-terranex-mini-sdi", "Blackmagic Design", "Teranex Mini SDI to HDMI 12G", "Converters & Sync", 1, 18, "MAIN RACK", [
    ["12G-SDI IN", "in", "12g-sdi", "BNC"], ["OPTICAL IN", "in", "fiber-video", "LC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"],
    ["AES/ANALOG OUT", "out", "analog-line", "XLR"], ["POE+ / AC", "in", "ac-mains", "IEC"],
  ]],
  ["aja-ha5-12g", "AJA", "HA5-12G HDMI 2.0 to 12G-SDI", "Converters & Sync", 0, 12, "DESK", [
    ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["12G-SDI OUT 1", "out", "12g-sdi", "BNC"], ["12G-SDI OUT 2", "out", "12g-sdi", "BNC"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["aja-fi2-12g", "AJA", "FiDO-2T-12G Dual Fiber TX", "Converters & Sync", 0, 10, "STAGE", [
    ["12G-SDI IN 1", "in", "12g-sdi", "BNC"], ["12G-SDI IN 2", "in", "12g-sdi", "BNC"], ["FIBER OUT 1-2", "out", "fiber-video", "LC"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["aja-fido-2r-12g", "AJA", "FiDO-2R-12G Dual Fiber RX", "Converters & Sync", 0, 10, "MAIN RACK", [
    ["FIBER IN 1-2", "in", "fiber-video", "LC"], ["12G-SDI OUT 1", "out", "12g-sdi", "BNC"], ["12G-SDI OUT 2", "out", "12g-sdi", "BNC"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["decimator-md-hx", "Decimator", "MD-HX HDMI/SDI Cross Converter", "Converters & Sync", 0, 8, "FOH DESK", [
    ["3G-SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["3G-SDI OUT 1-4", "out", "3g-sdi", "BNC"],
    ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["decimator-12g-cross", "Decimator", "12G-CROSS 4K Cross Converter", "Converters & Sync", 0, 12, "FOH", [
    ["12G-SDI IN", "in", "12g-sdi", "BNC"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["12G-SDI OUT 1-4", "out", "12g-sdi", "BNC"],
    ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["kiloview-n60", "Kiloview", "N60 4K NDI Bi-Directional Conv", "Converters & Sync", 0, 10, "CAMERA", [
    ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["NDI / PoE+", "bi", "ndi-hb", "RJ45"], ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"],
    ["3.5MM AUD", "bi", "analog-line", "3.5mm"],
  ]],
  ["birddog-4k-sdi", "BirdDog", "4K 12G-SDI NDI Converter", "Converters & Sync", 0, 14, "MAIN RACK", [
    ["12G-SDI IN", "in", "12g-sdi", "BNC"], ["NDI / 10GbE PoE", "bi", "ndi-hb", "RJ45"], ["12G-SDI OUT", "out", "12g-sdi", "BNC"],
    ["INTERCOM", "bi", "intercom", "3.5mm"],
  ]],
  ["crestron-dm-tx-201", "Crestron", "DM-TX-201-C Transmitter", "Converters & Sync", 0, 14, "WALL / TABLE", [
    ["HDMI IN", "in", "hdmi-20", "HDMI"], ["VGA IN", "in", "vga-comp", "HD15"], ["LAN", "bi", "eth-1g", "RJ45"],
    ["DM HDBT OUT", "out", "hdbaset", "RJ45"], ["24V DC", "in", "dc-24v", "Terminal"],
  ]],
  ["crestron-dm-rmc-4kz", "Crestron", "DM-RMC-4KZ-100-C Scaler RX", "Converters & Sync", 0, 18, "BEHIND DISP", [
    ["DM HDBT IN", "in", "hdbaset", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"],
    ["IR OUT", "out", "ir-ctrl", "Terminal"], ["RELAY", "out", "gpio", "Terminal"],
  ]],
  ["extron-dtp-tx-4k", "Extron", "DTP HDMI 4K 230 Tx", "Converters & Sync", 0, 11, "LECTERN", [
    ["HDMI IN", "in", "hdmi-20", "HDMI"], ["AUD IN", "in", "analog-line", "3.5mm"], ["RS-232", "bi", "rs232", "Terminal"],
    ["DTP OUT", "out", "hdbaset", "RJ45"], ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["rosendahl-nanosyncs", "Rosendahl", "Nanosyncs HD Sync Generator", "Converters & Sync", 1, 20, "CORE RACK", [
    ["GPS 10MHZ", "in", "gps-10mhz", "BNC"], ["TRI-LEVEL 1-4", "out", "genlock", "BNC"], ["BLACKBURST", "out", "blackburst", "BNC"],
    ["WORD CLOCK", "out", "wordclock", "BNC"], ["LTC OUT", "out", "ltc-timecode", "XLR"], ["AC IN", "in", "ups-backup", "IEC"],
  ]],
  ["evertz-5700msc", "Evertz", "5700MSC Master Clock / SPG", "Converters & Sync", 1, 55, "CORE RACK", [
    ["GPS / PTP", "bi", "ptp-v2", "RJ45"], ["TRI-LEVEL 1-6", "out", "genlock", "BNC"], ["10MHZ REF", "out", "gps-10mhz", "BNC"],
    ["LTC 1-2", "out", "ltc-timecode", "BNC"], ["WORD CLOCK", "out", "wordclock", "BNC"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],

  // ── Broadcast Cameras & Sources ───────────────────────────────────
  ["sony-fx6", "Sony", "FX6 Full-Frame Cinema Camera", "Cameras & Sources", 0, 18, "STAGE CAM", [
    ["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["TC IN/OUT", "bi", "ltc-timecode", "BNC"],
    ["XLR IN 1-2", "in", "analog-mic", "XLR"], ["19.5V DC", "in", "dc-24v", "Barrel"],
  ]],
  ["bmd-ursa-broadcast-g2", "Blackmagic Design", "URSA Broadcast G2 + Fiber", "Cameras & Sources", 0, 42, "TRIPOD", [
    ["SMPTE FIBER", "bi", "fiber-video", "LEMO"], ["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"],
    ["XLR IN 1-2", "in", "analog-mic", "XLR"], ["INTERCOM", "bi", "intercom", "XLR-5"], ["12V XLR4", "in", "dc-12v", "XLR-4"],
  ]],
  ["bmd-camera-fiber-conv", "Blackmagic Design", "Studio Fiber Converter (CCU)", "Cameras & Sources", 2, 165, "CORE RACK", [
    ["SMPTE FIBER", "bi", "fiber-video", "LEMO"], ["RETURN SDI 1-3", "in", "12g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"],
    ["INTERCOM", "bi", "intercom", "RJ45"], ["TALLY IN", "in", "tally", "DB25"], ["CAM 12G OUT", "out", "12g-sdi", "BNC"],
    ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["canon-cr-n700", "Canon", "CR-N700 4K PTZ Camera", "Cameras & Sources", 0, 22, "HALL WALL", [
    ["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["NDI / PoE++", "bi", "ndi-hb", "RJ45"],
    ["GENLOCK IN", "in", "genlock", "BNC"], ["RS-422", "bi", "rs422", "RJ45"],
  ]],
  ["canon-rc-ip1000", "Canon", "RC-IP1000 PTZ Controller", "Cameras & Sources", 0, 15, "CAM DESK", [
    ["IP CTRL PoE+", "bi", "poe-plus", "RJ45"], ["RS-422", "bi", "rs422", "RJ45"], ["12G-SDI MON", "in", "12g-sdi", "BNC"],
    ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "XLR-4"],
  ]],
  ["apple-tv-4k", "Apple", "Apple TV 4K Signage/BYOD", "Cameras & Sources", 0, 8, "CRED RACK", [
    ["1GbE LAN", "bi", "eth-1g", "RJ45"], ["HDMI 2.1 OUT", "out", "hdmi-21", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["mac-studio-qlab", "Apple", "Mac Studio (QLab / Playback)", "Cameras & Sources", 0, 110, "FOH DESK", [
    ["10GbE LAN", "bi", "eth-10g", "RJ45"], ["HDMI 2.1 OUT", "out", "hdmi-21", "HDMI"], ["TB4 VIDEO 1-2", "out", "thunderbolt", "USB-C"],
    ["USB AUDIO", "bi", "usb-audio", "USB-C"], ["AC IN", "in", "ups-backup", "IEC"],
  ]],
  ["barco-clickshare-cx50", "Barco", "ClickShare CX-50 Gen2 Base", "Cameras & Sources", 0, 24, "CONF TABLE", [
    ["HDMI IN", "in", "hdmi-20", "HDMI"], ["1GbE LAN", "bi", "eth-1g", "RJ45"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"],
    ["USB-C BYOM", "bi", "usb-data", "USB-C"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["logitech-rally-bar", "Logitech", "Rally Bar Video Conf Appliance", "Cameras & Sources", 0, 38, "WALL", [
    ["HDMI IN", "in", "hdmi-20", "HDMI"], ["LAN PoE", "bi", "eth-1g", "RJ45"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"],
    ["USB-C", "bi", "usb-data", "USB-C"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["cisco-room-kit-eq", "Cisco", "Room Kit EQ Codec", "Cameras & Sources", 1, 80, "CRED RACK", [
    ["HDMI IN 1-3", "in", "hdmi-20", "HDMI"], ["PoE+ CAM/MIC", "bi", "poe-plus", "RJ45"], ["LAN CTRL", "bi", "eth-1g", "RJ45"],
    ["HDMI OUT 1-3", "out", "hdmi-20", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],

  // ── Recording & Streaming ─────────────────────────────────────────
  ["bmd-hyperdeck-hd-plus", "Blackmagic Design", "HyperDeck Studio HD Plus", "Recording & Streaming", 1, 25, "MAIN RACK", [
    ["3G-SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["REF IN", "in", "genlock", "BNC"],
    ["1GbE LAN", "bi", "eth-1g", "RJ45"], ["3G-SDI OUT", "out", "3g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["bmd-web-presenter-4k", "Blackmagic Design", "Web Presenter 4K Streamer", "Recording & Streaming", 0, 22, "MAIN RACK", [
    ["12G-SDI IN", "in", "12g-sdi", "BNC"], ["WAN STREAM", "out", "wan-uplink", "RJ45"], ["SDI MON OUT", "out", "3g-sdi", "BNC"],
    ["HDMI MON OUT", "out", "hdmi-20", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["epiphan-pearl-2", "Epiphan", "Pearl-2 Rack Lecture Capture", "Recording & Streaming", 2, 75, "MAIN RACK", [
    ["12G-SDI IN 1-2", "in", "12g-sdi", "BNC"], ["HDMI IN 1-2", "in", "hdmi-20", "HDMI"], ["XLR AUD IN", "in", "analog-line", "XLR"],
    ["LAN / RTMP", "bi", "wan-uplink", "RJ45"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["aja-ki-pro-ultra-12g", "AJA", "Ki Pro Ultra 12G 4-Ch Recorder", "Recording & Streaming", 2, 95, "CORE RACK", [
    ["12G-SDI IN 1-4", "in", "12g-sdi", "BNC"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["GENLOCK IN", "in", "genlock", "BNC"],
    ["LTC IN", "in", "ltc-timecode", "BNC"], ["LAN", "bi", "eth-1g", "RJ45"], ["12G-SDI OUT 1-4", "out", "12g-sdi", "BNC"],
    ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["teradek-cube-755", "Teradek", "Cube 755 HEVC Encoder", "Recording & Streaming", 0, 14, "MAIN RACK", [
    ["3G-SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["LAN / WAN", "bi", "wan-uplink", "RJ45"],
    ["12V DC", "in", "dc-12v", "LEMO"],
  ]],

  // ── Displays, Projectors & LED ────────────────────────────────────
  ["samsung-qm98c", "Samsung", "QM98C 98\" 4K Signage Display", "Displays & LED", 0, 310, "CONF WALL", [
    ["HDMI IN 1-3", "in", "hdmi-20", "HDMI"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["LAN CTRL", "bi", "eth-1g", "RJ45"],
    ["RS-232", "bi", "rs232", "3.5mm"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["lg-86uh5n", "LG", "86UH5N-E 86\" UHD Signage", "Displays & LED", 0, 240, "LOBBY", [
    ["HDMI IN 1-3", "in", "hdmi-20", "HDMI"], ["DP IN", "in", "displayport", "DisplayPort"], ["LAN", "bi", "eth-1g", "RJ45"],
    ["RS-232", "bi", "rs232", "3.5mm"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["epson-eb-pu2220b", "Epson", "EB-PU2220B 20,000lm Laser Proj", "Displays & LED", 0, 1300, "HALL TRUSS", [
    ["3G-SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["HDBaseT IN", "in", "hdbaset", "RJ45"],
    ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC 20A", "in", "ac-20a", "IEC"],
  ]],
  ["christie-griffyn-4k35", "Christie", "Griffyn 4K35-RGB Laser Proj", "Displays & LED", 0, 2900, "FOH BOOTH", [
    ["12G-SDI IN 1-4", "in", "12g-sdi", "BNC"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"],
    ["FIBER IN", "in", "fiber-video", "QSFP"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["3-PHASE AC", "in", "ac-3phase", "PowerCON"],
  ]],
  ["novastar-vx1000", "NovaStar", "VX1000 All-in-One LED Proc", "Displays & LED", 2, 70, "MAIN RACK", [
    ["HDMI 1.4/2.0", "in", "hdmi-20", "HDMI"], ["3G-SDI IN", "in", "3g-sdi", "BNC"], ["GENLOCK IN", "in", "genlock", "BNC"],
    ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["LED RJ45 1-10", "out", "led-data", "RJ45"], ["OPT OUT 1-2", "out", "fiber-video", "LC"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["brompton-tessera-sx40", "Brompton", "Tessera SX40 4K LED Processor", "Displays & LED", 2, 120, "LED RACK", [
    ["12G-SDI IN", "in", "12g-sdi", "BNC"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"],
    ["GENLOCK IN", "in", "genlock", "BNC"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["XD DATA 1-2", "out", "fiber-video", "LC"],
    ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["brompton-tessera-xd10", "Brompton", "Tessera XD 10G Data Dist", "Displays & LED", 1, 45, "LED WALL", [
    ["10G FIBER IN", "in", "fiber-video", "LC"], ["LED DATA 1-10", "out", "led-data", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["bmd-smartview-duo", "Blackmagic Design", "SmartView Duo Dual 8\" Monitor", "Displays & LED", 3, 22, "MAIN RACK", [
    ["3G-SDI IN 1", "in", "3g-sdi", "BNC"], ["3G-SDI IN 2", "in", "3g-sdi", "BNC"], ["LAN CTRL", "bi", "eth-1g", "RJ45"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],
  ["sony-bvm-hx310", "Sony", "BVM-HX310 4K HDR Reference Mon", "Displays & LED", 0, 140, "COLOR SUITE", [
    ["12G-SDI IN 1-4", "in", "12g-sdi", "BNC"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["LAN CTRL", "bi", "eth-1g", "RJ45"],
    ["UPS AC", "in", "ups-backup", "IEC"],
  ]],

  // ── Audio DSP & Mixing Consoles ───────────────────────────────────
  ["qsc-core-8-flex", "QSC", "Q-SYS Core 8 Flex DSP", "Audio & DSP", 1, 35, "CRED RACK", [
    ["FLEX IN 1-8", "in", "analog-mic", "Terminal"], ["Q-LAN / DANTE", "bi", "qsys-qlan", "RJ45"], ["GPIO", "bi", "gpio", "Terminal"],
    ["RS-232", "bi", "rs232", "Terminal"], ["FLEX OUT 1-8", "out", "analog-line", "Terminal"], ["PoE+ / 24V", "in", "poe-plus", "RJ45"],
  ]],
  ["qsc-core-510i", "QSC", "Q-SYS Core 510i Integrated", "Audio & DSP", 2, 140, "CORE RACK", [
    ["LAN A (Q-LAN)", "bi", "qsys-qlan", "RJ45"], ["LAN B (DANTE)", "bi", "dante", "RJ45"], ["AES3 I/O", "bi", "aes-ebu", "DB25"],
    ["MIC/LINE CARD", "in", "analog-mic", "Terminal"], ["LINE OUT CARD", "out", "analog-line", "Terminal"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["biamp-tesira-server-io", "Biamp", "Tesira SERVER-IO AVB/Dante", "Audio & DSP", 3, 180, "CORE RACK", [
    ["DANTE CARD", "bi", "dante", "RJ45"], ["AVB NETWORK", "bi", "eth-1g", "RJ45"], ["MIC/LINE 1-12", "in", "analog-mic", "Terminal"],
    ["LINE OUT 1-12", "out", "analog-line", "Terminal"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["allenheath-dlive-cdm48", "Allen & Heath", "dLive CDM48 MixRack", "Audio & DSP", 7, 160, "STAGE RACK", [
    ["XLR IN 1-48", "in", "analog-mic", "XLR"], ["GIGACE TRUNK", "bi", "eth-1g", "RJ45"], ["DANTE 128x128", "bi", "dante", "RJ45"],
    ["WORD CLOCK", "bi", "wordclock", "BNC"], ["XLR OUT 1-24", "out", "analog-line", "XLR"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["allenheath-sq6", "Allen & Heath", "SQ-6 48-Ch Digital Console", "Audio & DSP", 0, 110, "FOH DESK", [
    ["LOCAL MIC 1-24", "in", "analog-mic", "XLR"], ["SLINK STAGEBOX", "bi", "eth-1g", "RJ45"], ["DANTE CARD", "bi", "dante", "RJ45"],
    ["CTRL LAN", "bi", "mgmt-lan", "RJ45"], ["MAIN OUT L/R", "out", "analog-line", "XLR"], ["AC IN", "in", "ups-backup", "IEC"],
  ]],
  ["digico-quantum-225", "DiGiCo", "Quantum 225 Digital Console", "Audio & DSP", 0, 220, "FOH DESK", [
    ["OPTOCORE LOOP", "bi", "madi-opt", "HMA"], ["MADI COAX 1-2", "bi", "madi-coax", "BNC"], ["DANTE DMI", "bi", "dante", "RJ45"],
    ["WORD CLOCK", "bi", "wordclock", "BNC"], ["LOCAL I/O", "out", "analog-line", "XLR"], ["DUAL AC", "in", "ups-backup", "IEC"],
  ]],
  ["digico-sd-rack", "DiGiCo", "SD-Rack 56-In Stagebox", "Audio & DSP", 11, 240, "STAGE", [
    ["MIC IN 1-56", "in", "analog-mic", "XLR"], ["OPTOCORE", "bi", "madi-opt", "HMA"], ["MADI AUX", "bi", "madi-coax", "BNC"],
    ["WORD CLOCK", "in", "wordclock", "BNC"], ["LINE OUT 1-24", "out", "analog-line", "XLR"], ["DUAL AC", "in", "ups-backup", "IEC"],
  ]],
  ["midas-dl32", "Midas", "DL32 32x16 AES50 Stagebox", "Audio & DSP", 3, 55, "STAGE", [
    ["MIDAS MIC 1-32", "in", "analog-mic", "XLR"], ["AES50 A/B", "bi", "aes67", "RJ45"], ["ADAT OUT", "out", "toslink", "TOSLINK"],
    ["XLR OUT 1-16", "out", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["audinate-avio-2ch", "Audinate", "Dante AVIO 2-Ch Analog Output", "Audio & DSP", 0, 3, "SPEAKER", [
    ["DANTE PoE", "in", "dante", "RJ45"], ["XLR OUT L/R", "out", "analog-line", "XLR"],
  ]],

  // ── Microphones, Wireless & Intercom ──────────────────────────────
  ["shure-ad4q", "Shure", "Axient Digital AD4Q Quad RX", "Microphones & Wireless", 1, 45, "RF RACK", [
    ["RF ANT A/B", "in", "rf-ant", "BNC"], ["DANTE PRI/SEC", "out", "dante", "RJ45"], ["CTRL LAN", "bi", "eth-1g", "RJ45"],
    ["WORD CLOCK", "in", "wordclock", "BNC"], ["XLR / AES OUT", "out", "aes-ebu", "XLR"], ["AC IN", "in", "ups-backup", "IEC"],
  ]],
  ["shure-psm1000", "Shure", "PSM 1000 P10T Dual IEM TX", "Microphones & Wireless", 1, 35, "RF RACK", [
    ["XLR IN 1-4", "in", "analog-line", "XLR"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["RF ANT OUT", "out", "rf-ant", "BNC"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["shure-ua844", "Shure", "UA844+SWB Antenna Dist", "Microphones & Wireless", 1, 15, "RF RACK", [
    ["RF ANT A/B IN", "in", "rf-ant", "BNC"], ["RF DIST OUT 1-4", "out", "rf-ant", "BNC"], ["15V DC DIST", "out", "dc-12v", "Barrel"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["sennheiser-ew-dx-em4", "Sennheiser", "EW-DX EM 4 Dante Quad RX", "Microphones & Wireless", 1, 32, "RF RACK", [
    ["RF ANT A/B", "in", "rf-ant", "BNC"], ["DANTE PRI/SEC", "out", "dante", "RJ45"], ["CTRL LAN", "bi", "eth-1g", "RJ45"],
    ["XLR OUT 1-4", "out", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["clearcom-arcadia", "Clear-Com", "Arcadia Central Intercom", "Intercom & Comms", 1, 75, "COMMS RACK", [
    ["DANTE 64-CH", "bi", "dante", "RJ45"], ["AES67 / IP", "bi", "aes67", "RJ45"], ["2-WIRE PARTYLINE", "bi", "intercom", "XLR"],
    ["4-WIRE I/O", "bi", "analog-line", "RJ45"], ["GPIO", "bi", "gpio", "DB25"], ["AC IN", "in", "ups-backup", "IEC"],
  ]],
  ["clearcom-freespeak-ipt", "Clear-Com", "FreeSpeak II IP Transceiver", "Intercom & Comms", 0, 12, "STAGE CEILING", [
    ["AES67 / PoE+", "bi", "poe-plus", "RJ45"], ["COMMS LINK", "bi", "intercom", "RJ45"],
  ]],
  ["riedel-bolero-ant", "Riedel", "Bolero Wireless Antenna (AES67)", "Intercom & Comms", 0, 13, "CATWALK", [
    ["AES67 / PoE+", "bi", "aes67", "RJ45"], ["PTP v2 SYNC", "in", "ptp-v2", "RJ45"],
  ]],
  ["riedel-artist-1024", "Riedel", "Artist-1024 Intercom Frame", "Intercom & Comms", 2, 240, "CORE RACK", [
    ["AES67 / SMPTE", "bi", "st2110-a", "SFP+"], ["MADI", "bi", "madi-coax", "BNC"], ["PTP v2 IN", "in", "ptp-v2", "RJ45"],
    ["GPIO", "bi", "gpio", "DB25"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],

  // ── Amplifiers & Speakers ─────────────────────────────────────────
  ["qsc-spa-q200", "QSC", "SPA-Q 200-4 Compact Amp", "Amplifiers & Speakers", 1, 140, "CRED RACK", [
    ["Q-LAN / AES67", "in", "qsys-qlan", "RJ45"], ["LINE IN", "in", "analog-line", "Terminal"], ["SPK OUT 1-4", "out", "speaker-hi", "Terminal"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["l-acoustics-la4x", "L-Acoustics", "LA4X Amplified Controller", "Amplifiers & Speakers", 2, 650, "AMP RACK", [
    ["AES/EBU IN", "in", "aes-ebu", "XLR"], ["ANALOG IN 1-4", "in", "analog-line", "XLR"], ["L-NET CTRL", "bi", "eth-1g", "RJ45"],
    ["NL4 SPK OUT", "out", "speaker-lo", "speakON"], ["AC 20A", "in", "ac-20a", "PowerCON"],
  ]],
  ["l-acoustics-la12x", "L-Acoustics", "LA12X High-Power Amp", "Amplifiers & Speakers", 2, 1600, "AMP RACK", [
    ["AVB / MILAN", "bi", "eth-1g", "etherCON"], ["AES/EBU IN", "in", "aes-ebu", "XLR"], ["CA-COM SPK OUT", "out", "speaker-lo", "speakON"],
    ["AC 20A", "in", "ac-20a", "PowerCON"],
  ]],
  ["d-and-b-d80", "d&b audiotechnik", "D80 4-Ch Tour Amp", "Amplifiers & Speakers", 2, 1400, "AMP RACK", [
    ["AES/EBU IN", "in", "aes-ebu", "XLR"], ["OCA / LAN", "bi", "eth-1g", "RJ45"], ["NL4 SPK OUT", "out", "speaker-lo", "speakON"],
    ["AC 20A", "in", "ac-20a", "PowerCON"],
  ]],
  ["meyer-upq-d1", "Meyer Sound", "UPQ-D1 Self-Powered Speaker", "Amplifiers & Speakers", 0, 320, "STAGE L/R", [
    ["XLR BAL IN", "in", "analog-line", "XLR"], ["RMS NET", "bi", "mgmt-lan", "RJ45"], ["AC POWERCON", "in", "ac-mains", "PowerCON"],
  ]],
  ["qsc-k12-2", "QSC", "K12.2 Powered Loudspeaker", "Amplifiers & Speakers", 0, 180, "STAGE MONITOR", [
    ["MIC/LINE IN A", "in", "analog-line", "XLR"], ["LINE IN B", "in", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"],
  ]],

  // ── Network & AVoIP Switches ──────────────────────────────────────
  ["netgear-m4250-26g4f", "NETGEAR AV", "M4250-26G4F-PoE++ AV Switch", "Network & IT", 1, 720, "MAIN RACK", [
    ["PoE++ 1-24", "bi", "poe-plus", "RJ45"], ["DANTE VLAN 10", "bi", "dante", "RJ45"], ["NDI VLAN 20", "bi", "ndi-hb", "RJ45"],
    ["SFP+ UPLINK 1-4", "bi", "sfp-10g", "SFP+"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["netgear-m4350-24x4v", "NETGEAR AV", "M4350-24X4V 10G/25G SMPTE Sw", "Network & IT", 1, 210, "CORE RACK", [
    ["10G PORTS 1-24", "bi", "eth-10g", "RJ45"], ["25G SFP28 1-4", "bi", "sfp-25g", "SFP28"], ["PTP v2 BOUNDARY", "out", "ptp-v2", "RJ45"],
    ["2110 VIDEO", "bi", "st2110-v", "SFP+"], ["UPS AC", "in", "ups-backup", "IEC"],
  ]],
  ["luminex-gigacore-16i", "Luminex", "GigaCore 16i Tour Switch", "Network & IT", 1, 90, "FOH RACK", [
    ["1GbE PoE+ 1-12", "bi", "poe-plus", "etherCON"], ["DANTE GROUP", "bi", "dante", "etherCON"], ["SACN GROUP", "bi", "sacn-artnet", "etherCON"],
    ["FIBER 1-4", "bi", "fiber-sm", "OpticalCON"], ["AC POWERCON", "in", "ups-backup", "PowerCON"],
  ]],
  ["ubiquiti-usw-pro-48", "Ubiquiti", "UniFi Pro 48 PoE Switch", "Network & IT", 1, 600, "IDF RACK", [
    ["PoE+ 1-48", "bi", "poe-plus", "RJ45"], ["SFP+ 10G 1-4", "bi", "sfp-10g", "SFP+"], ["MGMT VLAN", "bi", "mgmt-lan", "RJ45"],
    ["AC IN", "in", "ac-mains", "IEC"],
  ]],
  ["ubiquiti-udm-pro-max", "Ubiquiti", "Dream Machine Pro Max Router", "Network & IT", 1, 60, "CORE RACK", [
    ["WAN 2.5G / SFP+", "in", "wan-uplink", "RJ45"], ["LAN 1-8", "bi", "eth-1g", "RJ45"], ["10G SFP+ LAN", "bi", "sfp-10g", "SFP+"],
    ["AC IN", "in", "ups-backup", "IEC"],
  ]],

  // ── Control & Lighting ────────────────────────────────────────────
  ["extron-ipcp-pro-360q", "Extron", "IPCP Pro 360Q xi Processor", "Control & Lighting", 1, 20, "MAIN RACK", [
    ["AV LAN", "bi", "av-vlan", "RJ45"], ["RS-232 1-3", "bi", "rs232", "Terminal"], ["IR / SERIAL", "out", "ir-ctrl", "Terminal"],
    ["RELAY 1-4", "out", "gpio", "Terminal"], ["12V DC", "in", "dc-12v", "Terminal"],
  ]],
  ["qsc-tsc-101-g3", "QSC", "Q-SYS TSC-101-G3 10\" Touch", "Control & Lighting", 0, 12, "LECTERN / WALL", [
    ["Q-LAN / PoE", "bi", "qsys-qlan", "RJ45"],
  ]],
  ["ma-grandma3-light", "MA Lighting", "grandMA3 Light Lighting Console", "Control & Lighting", 0, 250, "FOH LIGHTING", [
    ["SACN / MA-NET", "out", "sacn-artnet", "etherCON"], ["DMX OUT A-F", "out", "dmx512", "XLR-5"], ["LTC IN", "in", "ltc-timecode", "XLR"],
    ["DP EXT MON", "out", "displayport", "DisplayPort"], ["UPS AC", "in", "ups-backup", "PowerCON"],
  ]],
  ["etc-response-mk2", "ETC", "Response Mk2 4-Port DMX Node", "Control & Lighting", 1, 15, "DIMMER RACK", [
    ["sACN PoE IN", "in", "sacn-artnet", "RJ45"], ["DMX OUT 1-4", "out", "dmx512", "XLR-5"],
  ]],
  ["adder-xdip-tx", "Adder", "ADDERLink XDIP KVM Transmitter", "Control & Lighting", 0, 10, "WORKSTATION", [
    ["HDMI IN", "in", "hdmi-20", "HDMI"], ["USB KVM", "bi", "kvm", "USB-B"], ["LAN PoE", "bi", "eth-1g", "RJ45"],
  ]],
  ["adder-infinity-4000", "Adder", "ALIF4000R Dual 4K KVM RX", "Control & Lighting", 0, 22, "OPS DESK", [
    ["10G FIBER", "bi", "sfp-10g", "SFP+"], ["DP OUT 1-2", "out", "displayport", "DisplayPort"], ["USB HID", "bi", "kvm", "USB-A"],
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],

  // ── Power, Patch Panels & Rack Accessories ────────────────────────
  ["furman-f1500-ups", "Furman", "F1500-UPS Voltage Reg & UPS", "Power & Distribution", 2, 45, "MAIN RACK", [
    ["AC 15A IN", "in", "ac-mains", "NEMA"], ["SNMP LAN", "bi", "mgmt-lan", "RJ45"], ["UPS BANK 1-2", "out", "ups-backup", "NEMA"],
  ]],
  ["middle-atlantic-pd-915r", "Middle Atlantic", "PD-915R 9-Outlet Rack PDU", "Power & Distribution", 1, 0, "MAIN RACK", [
    ["AC 15A IN", "in", "ac-mains", "NEMA"], ["OUTLETS 1-9", "out", "ac-mains", "NEMA"],
  ]],
  ["middle-atlantic-ups-2200r", "Middle Atlantic", "UPS-2200R Online 2200VA", "Power & Distribution", 2, 50, "CORE RACK", [
    ["AC 20A IN", "in", "ac-20a", "NEMA"], ["LAN MGMT", "bi", "mgmt-lan", "RJ45"], ["UPS OUT A/B", "out", "ups-backup", "NEMA"],
  ]],
  ["neutrik-patch-24-cat6", "Neutrik", "24-Port Cat6A Feedthrough Panel", "Patch Panels & Wall Plates", 1, 0, "MAIN RACK", [
    ["REAR 1-12", "bi", "eth-10g", "RJ45"], ["FRONT 1-12", "bi", "eth-10g", "RJ45"],
  ]],
  ["canare-32ch-bnc", "Canare", "32MD-ST 12G-SDI Video Patch", "Patch Panels & Wall Plates", 1, 0, "CORE RACK", [
    ["SRC IN 1-16", "in", "12g-sdi", "BNC"], ["DEST OUT 1-16", "out", "12g-sdi", "BNC"],
  ]],
  ["bittree-48-tt", "Bittree", "48-Point TT/Bantam Audio Patch", "Patch Panels & Wall Plates", 1, 0, "CORE RACK", [
    ["NORM IN 1-24", "in", "analog-line", "DB25"], ["NORM OUT 1-24", "out", "analog-line", "DB25"],
  ]],
  ["crestron-mp-wp181", "Crestron", "MP-WP181 Wall Plate HDMI+LAN", "Patch Panels & Wall Plates", 0, 0, "WALL BOX", [
    ["HDMI FRONT", "in", "hdmi-20", "HDMI"], ["LAN FRONT", "bi", "eth-1g", "RJ45"], ["HDMI REAR", "out", "hdmi-20", "HDMI"],
  ]],
  ["ma-rack-blank-1u", "Middle Atlantic", "BL1 1U Flanged Blank Panel", "Rack Accessories", 1, 0, "MAIN RACK", []],
  ["ma-rack-vent-2u", "Middle Atlantic", "VT2 2U Perforated Vent Panel", "Rack Accessories", 2, 0, "MAIN RACK", []],
  ["ma-rack-shelf-2u", "Middle Atlantic", "U2 2U Solid Utility Shelf", "Rack Accessories", 2, 0, "MAIN RACK", []],
  ["ma-rack-fan-1u", "Middle Atlantic", "QFAN 1U Quiet Fan Tray", "Rack Accessories", 1, 18, "MAIN RACK", [
    ["12V DC", "in", "dc-12v", "Barrel"],
  ]],

  // ── Additional Broadcast, AVoIP, Audio, Control, Wireless & Power ──
  ["bmd-atem-1me-constellation", "Blackmagic Design", "ATEM 1 M/E Constellation HD", "Switchers & Matrices", 1, 45, "MAIN RACK", [["3G SDI 1-10", "in", "3g-sdi", "BNC"], ["REF IN", "in", "genlock", "BNC"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["PGM OUT 1-6", "out", "3g-sdi", "BNC"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["bmd-videohub-20", "Blackmagic Design", "Smart Videohub 20x20 12G", "Switchers & Matrices", 1, 55, "MAIN RACK", [["SDI IN 1-20", "in", "12g-sdi", "BNC"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["SDI OUT 1-20", "out", "12g-sdi", "BNC"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["extron-sw4-hd4k", "Extron", "SW4 HD 4K Plus Switcher", "Switchers & Matrices", 1, 15, "TABLE", [["HDMI IN 1-4", "in", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["extron-nav-e101", "Extron", "NAV E 101 DTP AVoIP Encoder", "Switchers & Matrices", 0, 14, "SOURCE", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["DANTE / AES67", "bi", "dante", "RJ45"], ["NAV 1GbE PoE", "bi", "poe-plus", "RJ45"]]],
  ["extron-nav-sd101", "Extron", "NAV SD 101 Scaling Decoder", "Switchers & Matrices", 0, 16, "DISPLAY", [["NAV 1GbE PoE", "bi", "poe-plus", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"]]],
  ["crestron-dm-nvx-e30", "Crestron", "DM-NVX-E30 Encoder", "Switchers & Matrices", 1, 16, "SOURCE RACK", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["NVX 1GbE PoE+", "bi", "poe-plus", "RJ45"]]],
  ["crestron-dm-nvx-d30", "Crestron", "DM-NVX-D30 Decoder", "Switchers & Matrices", 1, 16, "DISPLAY", [["NVX 1GbE PoE+", "bi", "poe-plus", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["LAN", "bi", "eth-1g", "RJ45"]]],
  ["zeevee-zyper4k-enc", "ZeeVee", "ZyPer4K SDVoE Encoder", "Switchers & Matrices", 0, 18, "MAIN RACK", [["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["SDVoE 10G SFP+", "out", "sdvoe", "SFP+"], ["RS-232", "bi", "rs232", "Terminal"]]],
  ["zeevee-zyper4k-dec", "ZeeVee", "ZyPer4K SDVoE Decoder", "Switchers & Matrices", 0, 18, "DISPLAY", [["SDVoE 10G SFP+", "in", "sdvoe", "SFP+"], ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"], ["USB KVM", "bi", "kvm", "USB-A"]]],
  ["aurora-vlx-tc1", "Aurora", "VLX-TC1 4K60 Transceiver", "Switchers & Matrices", 0, 15, "WALL", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["1GbE PoE", "bi", "poe-plus", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"]]],
  ["kramer-kds-en7", "Kramer", "KDS-EN7 AVoIP Encoder", "Switchers & Matrices", 0, 14, "LECTERN", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["LAN PoE+", "bi", "poe-plus", "RJ45"], ["RS-232", "bi", "rs232", "Terminal"]]],
  ["kramer-kds-dec7", "Kramer", "KDS-DEC7 AVoIP Decoder", "Switchers & Matrices", 0, 14, "DISPLAY", [["LAN PoE+", "bi", "poe-plus", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["ANALOG OUT", "out", "analog-line", "3.5mm"]]],
  ["svsi-n2412a-enc", "AMX", "SVSI N2412A JPEG2000 Enc", "Switchers & Matrices", 0, 12, "MAIN RACK", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["DANTE", "bi", "dante", "RJ45"], ["1GbE PoE", "bi", "poe-plus", "RJ45"]]],
  ["svsi-n2422a-dec", "AMX", "SVSI N2422A JPEG2000 Dec", "Switchers & Matrices", 0, 12, "DISPLAY", [["1GbE PoE", "bi", "poe-plus", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"]]],
  ["analogway-aquilon-rs2", "Analog Way", "Aquilon RS2 4K/8K Scaler", "Switchers & Matrices", 5, 520, "FOH RACK", [["12G-SDI IN", "in", "12g-sdi", "BNC"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["GENLOCK IN", "in", "genlock", "BNC"], ["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["roland-v8hd", "Roland", "V-8HD 8-Ch HDMI Switcher", "Switchers & Matrices", 0, 32, "DESK", [["HDMI IN 1-8", "in", "hdmi-20", "HDMI"], ["RCA AUD IN", "in", "analog-line", "RCA"], ["HDMI OUT 1-3", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"]]],

  ["aja-12gm", "AJA", "12GM 12G-SDI Mux/Demux", "Converters & Sync", 0, 12, "MAIN RACK", [["12G-SDI IN", "in", "12g-sdi", "BNC"], ["3G-SDI 1-4 OUT", "out", "3g-sdi", "BNC"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["aja-roi-dp", "AJA", "ROI-DP DisplayPort to SDI", "Converters & Sync", 0, 10, "FOH DESK", [["DP IN", "in", "displayport", "DisplayPort"], ["3G-SDI OUT", "out", "3g-sdi", "BNC"], ["HDMI LOOP", "out", "hdmi-20", "HDMI"]]],
  ["bmd-micro-sdi-hdmi", "Blackmagic Design", "Micro Converter BiDirect SDI/HDMI 12G", "Converters & Sync", 0, 5, "CAMERA", [["12G-SDI IN", "in", "12g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["USB-PD", "in", "usb-pd", "USB-C"]]],
  ["bmd-sdi-dist-4k", "Blackmagic Design", "Mini Converter SDI Distribution 4K", "Converters & Sync", 0, 7, "MAIN RACK", [["6G-SDI IN", "in", "6g-sdi", "BNC"], ["SDI OUT 1-8", "out", "6g-sdi", "BNC"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["theatrixx-xvision-sdi-hdmi", "Theatrixx", "xVision 12G-SDI to HDMI Tour", "Converters & Sync", 0, 9, "STAGE", [["12G-SDI IN", "in", "12g-sdi", "BNC"], ["HDMI 2.0 OUT", "out", "hdmi-20", "HDMI"], ["AC TRUE1", "in", "ac-mains", "PowerCON"]]],
  ["theatrixx-xvision-hdmi-sdi", "Theatrixx", "xVision HDMI to 12G-SDI Tour", "Converters & Sync", 0, 9, "STAGE", [["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["12G-SDI OUT 1-2", "out", "12g-sdi", "BNC"], ["AC TRUE1", "in", "ac-mains", "PowerCON"]]],
  ["extron-da2-hd-4k", "Extron", "DA2 HD 4K Plus 1x2 HDMI DA", "Converters & Sync", 0, 9, "CRED RACK", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["HDMI OUT 1-2", "out", "hdmi-20", "HDMI"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["extron-da4-hd-4k", "Extron", "DA4 HD 4K Plus 1x4 HDMI DA", "Converters & Sync", 1, 14, "MAIN RACK", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["HDMI OUT 1-4", "out", "hdmi-20", "HDMI"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["magewell-pro-conv-sdi", "Magewell", "Pro Convert SDI Plus NDI", "Converters & Sync", 0, 8, "MAIN RACK", [["3G-SDI IN", "in", "3g-sdi", "BNC"], ["NDI / PoE+", "out", "ndi-hb", "RJ45"]]],
  ["magewell-pro-conv-hdmi", "Magewell", "Pro Convert HDMI 4K Plus NDI", "Converters & Sync", 0, 10, "DESK", [["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["NDI / PoE+", "out", "ndi-hb", "RJ45"]]],
  ["lightware-hdmi-tps-tx97", "Lightware", "HDMI-TPS-TX97 HDBT Extender", "Converters & Sync", 0, 10, "WALL", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"], ["TPS / HDBT OUT", "out", "hdbaset", "RJ45"]]],
  ["lightware-hdmi-tps-rx97", "Lightware", "HDMI-TPS-RX97 HDBT Receiver", "Converters & Sync", 0, 12, "DISPLAY", [["TPS / HDBT IN", "in", "hdbaset", "RJ45"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["RS-232", "bi", "rs232", "Terminal"]]],

  ["sony-srg-x400", "Sony", "SRG-X400 HD/4K PTZ Camera", "Cameras & Sources", 0, 22, "CLASSROOM", [["3G-SDI OUT", "out", "3g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["NDI / PoE+", "bi", "ndi-hx", "RJ45"], ["VISCA RS-422", "bi", "rs422", "RJ45"]]],
  ["panasonic-aw-ue100", "Panasonic", "AW-UE100 4K60 NDI PTZ", "Cameras & Sources", 0, 30, "STAGE", [["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["NDI / PoE++", "bi", "ndi-hb", "RJ45"], ["GENLOCK", "in", "genlock", "BNC"]]],
  ["ptzoptics-move-4k", "PTZOptics", "Move 4K 20x NDI|HX PTZ", "Cameras & Sources", 0, 18, "WALL", [["3G-SDI OUT", "out", "3g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["NDI|HX / PoE+", "bi", "ndi-hx", "RJ45"], ["USB-C", "out", "usb-data", "USB-C"]]],
  ["birddog-p400", "BirdDog", "P400 4K Full NDI PTZ", "Cameras & Sources", 0, 20, "HALL", [["6G-SDI OUT", "out", "6g-sdi", "BNC"], ["HDMI OUT", "out", "hdmi-20", "HDMI"], ["NDI / PoE+", "bi", "ndi-hb", "RJ45"], ["GENLOCK", "in", "genlock", "BNC"]]],
  ["ross-ptz-12g", "Ross Video", "PTZ-12G 4K Camera", "Cameras & Sources", 0, 28, "STUDIO", [["12G-SDI OUT", "out", "12g-sdi", "BNC"], ["NDI / PoE+", "bi", "ndi-hx", "RJ45"], ["GENLOCK", "in", "genlock", "BNC"], ["RS-422", "bi", "rs422", "RJ45"]]],
  ["skaarhoj-ptz-pro", "SKAARHOJ", "PTZ Pro v2 Blue Pill Ctrl", "Cameras & Sources", 0, 10, "CAM DESK", [["PoE LAN CTRL", "bi", "poe-plus", "RJ45"]]],
  ["apple-macbook-pro", "Apple", "MacBook Pro Presenter Source", "Cameras & Sources", 0, 65, "LECTERN", [["HDMI OUT", "out", "hdmi-21", "HDMI"], ["USB-C ALT", "out", "usb-c-video", "USB-C"], ["USB-PD", "in", "usb-pd", "USB-C"]]],
  ["windows-vmix-server", "vMix / Custom", "4U vMix 4K Production Server", "Cameras & Sources", 4, 550, "CORE RACK", [["12G-SDI 1-4 IN", "in", "12g-sdi", "BNC"], ["10GbE NDI/2110", "bi", "eth-10g", "RJ45"], ["DANTE VIRTUAL", "bi", "dante", "RJ45"], ["12G-SDI 1-4 OUT", "out", "12g-sdi", "BNC"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["disguise-gx3", "disguise", "gx 3 Media Server", "Cameras & Sources", 4, 650, "SERVER RACK", [["12G-SDI IN 1-2", "in", "12g-sdi", "BNC"], ["GENLOCK IN", "in", "genlock", "BNC"], ["10G LAN", "bi", "eth-10g", "RJ45"], ["DP 1.4 OUT 1-4", "out", "displayport", "DisplayPort"], ["SACN OUT", "out", "sacn-artnet", "RJ45"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["resolume-arena-rig", "Resolume", "Arena 4K Playback Server", "Cameras & Sources", 2, 420, "FOH RACK", [["NDI / 10G LAN", "bi", "eth-10g", "RJ45"], ["DP OUT 1-4", "out", "displayport", "DisplayPort"], ["SACN / ARTNET", "out", "sacn-artnet", "RJ45"], ["LTC IN", "in", "ltc-timecode", "XLR"], ["UPS AC", "in", "ups-backup", "IEC"]]],

  ["lg-55vh7j-wall", "LG", "55VH7J-H 2x2 LCD Video Wall", "Displays & LED", 0, 620, "LOBBY WALL", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["DP IN/LOOP", "bi", "displayport", "DisplayPort"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["samsung-wall-iw008c", "Samsung", "The Wall 146\" MicroLED", "Displays & LED", 0, 1800, "LOBBY", [["HDMI 2.1 IN 1-3", "in", "hdmi-21", "HDMI"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC 20A", "in", "ac-20a", "Terminal"]]],
  ["barco-g62-w11", "Barco", "G62-W11 11,000lm Laser Proj", "Displays & LED", 0, 680, "CEILING", [["3G-SDI IN", "in", "3g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["HDBT IN", "in", "hdbaset", "RJ45"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["panasonic-pt-rq25k", "Panasonic", "PT-RQ25K 20,000lm 4K Laser", "Displays & LED", 0, 1450, "TRUSS", [["12G-SDI IN 1-4", "in", "12g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["DIGITAL LINK", "in", "hdbaset", "RJ45"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC 20A", "in", "ac-20a", "IEC"]]],
  ["novastar-mctrl4k", "NovaStar", "MCTRL4K LED Sending Box", "Displays & LED", 2, 100, "LED RACK", [["HDMI 2.0 IN", "in", "hdmi-20", "HDMI"], ["DP 1.2 IN", "in", "displayport", "DisplayPort"], ["GENLOCK IN", "in", "genlock", "BNC"], ["LED RJ45 1-16", "out", "led-data", "RJ45"], ["OPT FIBER 1-4", "out", "fiber-video", "LC"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["novastar-cvt10-pro", "NovaStar", "CVT10-Pro Fiber Converter", "Displays & LED", 1, 25, "LED WALL", [["10G OPT FIBER", "in", "fiber-video", "LC"], ["LED RJ45 1-10", "out", "led-data", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["bmd-smartscope-duo", "Blackmagic Design", "SmartScope Duo 4K Waveform", "Displays & LED", 3, 25, "MAIN RACK", [["6G-SDI IN 1-2", "in", "6g-sdi", "BNC"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["sony-pvm-x2400", "Sony", "PVM-X2400 24\" 4K QC Monitor", "Displays & LED", 0, 95, "ENG DESK", [["12G-SDI IN 1-4", "in", "12g-sdi", "BNC"], ["HDMI IN", "in", "hdmi-20", "HDMI"], ["LAN", "bi", "eth-1g", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],

  ["yamaha-ql1", "Yamaha", "QL1 32-Ch Dante Console", "Audio & DSP", 0, 95, "FOH DESK", [["LOCAL XLR 1-16", "in", "analog-mic", "XLR"], ["DANTE PRI/SEC", "bi", "dante", "RJ45"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["XLR OUT 1-8", "out", "analog-line", "XLR"], ["AC IN", "in", "ups-backup", "IEC"]]],
  ["yamaha-dm7", "Yamaha", "DM7 120-Ch Dante Console", "Audio & DSP", 0, 240, "FOH DESK", [["LOCAL XLR 1-32", "in", "analog-mic", "XLR"], ["DANTE PRI/SEC", "bi", "dante", "RJ45"], ["PY CARD MADI", "bi", "madi-coax", "BNC"], ["WORD CLOCK", "bi", "wordclock", "BNC"], ["XLR OUT 1-16", "out", "analog-line", "XLR"], ["DUAL AC", "in", "ups-backup", "IEC"]]],
  ["yamaha-tio1608-d2", "Yamaha", "Tio1608-D2 Dante Stagebox", "Audio & DSP", 3, 50, "STAGE", [["MIC IN 1-16", "in", "analog-mic", "XLR"], ["DANTE PRI/SEC", "bi", "dante", "RJ45"], ["LINE OUT 1-8", "out", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["allenheath-dx168", "Allen & Heath", "DX168 16x8 Portable Expander", "Audio & DSP", 0, 35, "STAGE", [["MIC IN 1-16", "in", "analog-mic", "XLR"], ["DX LINK A/B", "bi", "eth-1g", "etherCON"], ["XLR OUT 1-8", "out", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["qsc-qio-ml4i", "QSC", "QIO-ML4i 4-Ch Mic/Line Exp", "Audio & DSP", 0, 8, "TABLE", [["MIC/LINE 1-4", "in", "analog-mic", "Terminal"], ["Q-LAN PoE", "bi", "qsys-qlan", "RJ45"]]],
  ["qsc-qio-l4o", "QSC", "QIO-L4o 4-Ch Line Output", "Audio & DSP", 0, 8, "CRED RACK", [["Q-LAN PoE", "bi", "qsys-qlan", "RJ45"], ["LINE OUT 1-4", "out", "analog-line", "Terminal"]]],
  ["dante-avio-usb", "Audinate", "Dante AVIO USB-C 2x2 Adapter", "Audio & DSP", 0, 2, "DESK", [["DANTE PoE", "bi", "dante", "RJ45"], ["USB-C HOST", "bi", "usb-audio", "USB-C"]]],
  ["sonosax-r4-madi", "RME", "M-32 Pro II Dante 32-Ch Conv", "Audio & DSP", 1, 35, "CORE RACK", [["ANALOG IN 1-32", "in", "analog-line", "DB25"], ["DANTE PRI/SEC", "bi", "dante", "RJ45"], ["MADI COAX/OPT", "bi", "madi-coax", "BNC"], ["WORD CLOCK", "bi", "wordclock", "BNC"], ["ANALOG OUT 1-32", "out", "analog-line", "DB25"]]],
  ["focusrite-rednet-x2p", "Focusrite", "RedNet X2P 2x2 Dante I/O", "Audio & DSP", 0, 12, "DESK", [["MIC IN 1-2", "in", "analog-mic", "XLR"], ["DANTE PoE", "bi", "dante", "etherCON"], ["LINE OUT 1-2", "out", "analog-line", "XLR"]]],
  ["klang-konductor", "KLANG", "KONDUCTOR 128-Ch IEM Immersive", "Audio & DSP", 3, 120, "MON RACK", [["DANTE 64x64", "bi", "dante", "RJ45"], ["MADI", "bi", "madi-coax", "BNC"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["UPS AC", "in", "ups-backup", "IEC"]]],

  ["shure-mxa710", "Shure", "MXA710 Linear Array Mic 4ft", "Microphones & Wireless", 0, 10, "WALL", [["DANTE / PoE+", "out", "dante", "RJ45"]]],
  ["shure-mxa310", "Shure", "MXA310 Table Array Mic", "Microphones & Wireless", 0, 6, "CONF TABLE", [["DANTE / PoE", "out", "dante", "RJ45"]]],
  ["sennheiser-tcc2", "Sennheiser", "TeamConnect Ceiling 2 Mic", "Microphones & Wireless", 0, 12, "CEILING", [["DANTE PRI/SEC", "out", "dante", "RJ45"], ["PoE IN", "in", "poe-plus", "RJ45"]]],
  ["biamp-parle-tcm-x", "Biamp", "Parlé TCM-X Ceiling Beam Mic", "Microphones & Wireless", 0, 8, "CEILING", [["AVB / PoE+", "out", "poe-plus", "RJ45"]]],
  ["rf-venue-distro9", "RF Venue", "DISTRO9 HDR Antenna Dist", "Microphones & Wireless", 1, 20, "RF RACK", [["RF ANT A/B", "in", "rf-ant", "BNC"], ["RF OUT 1-9", "out", "rf-ant", "BNC"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["rf-venue-combine8", "RF Venue", "COMBINE8 IEM Antenna Comb", "Microphones & Wireless", 1, 24, "RF RACK", [["IEM RF IN 1-8", "in", "rf-ant", "BNC"], ["ANT OUT", "out", "rf-ant", "BNC"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["shure-ua874", "Shure", "UA874 Active Directional Ant", "Microphones & Wireless", 0, 2, "STAGE", [["RF ANT OUT", "out", "rf-ant", "BNC"]]],
  ["wisicons-slx-d4d", "Shure", "SLXD4D Dual Digital Receiver", "Microphones & Wireless", 1, 18, "MAIN RACK", [["RF ANT A/B", "in", "rf-ant", "BNC"], ["CTRL LAN", "bi", "eth-1g", "RJ45"], ["XLR OUT 1-2", "out", "analog-line", "XLR"], ["15V DC", "in", "dc-12v", "Barrel"]]],

  ["clearcom-fsii-base", "Clear-Com", "FreeSpeak II Base II Station", "Intercom & Comms", 1, 45, "COMMS RACK", [["ANT SPLITTER", "bi", "intercom", "RJ45"], ["2-WIRE A/B", "bi", "intercom", "XLR"], ["4-WIRE", "bi", "analog-line", "RJ45"], ["LAN CTRL", "bi", "eth-1g", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["clearcom-helixnet-hms", "Clear-Com", "HelixNet HMS-4X Main Station", "Intercom & Comms", 1, 60, "COMMS RACK", [["DANTE / LQ", "bi", "dante", "RJ45"], ["POWERLINE 1-2", "bi", "intercom", "XLR"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["clearcom-v12ld", "Clear-Com", "V12LD 12-Key IP Keypanel", "Intercom & Comms", 1, 18, "TD DESK", [["AES67 / LAN", "bi", "aes67", "RJ45"], ["HEADSET", "bi", "intercom", "XLR-4"], ["12V DC", "in", "dc-12v", "Barrel"]]],
  ["riedel-dsp2312", "Riedel", "SmartPanel RSP-2318 Keypanel", "Intercom & Comms", 1, 22, "PROD DESK", [["AES67 / SMPTE", "bi", "aes67", "RJ45"], ["HEADSET", "bi", "intercom", "XLR-4"]]],
  ["unity-intercom-srv", "Unity Intercom", "Unity Server Mac Bridge", "Intercom & Comms", 1, 35, "COMMS RACK", [["DANTE", "bi", "dante", "RJ45"], ["WAN / WIFI", "bi", "wan-uplink", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],

  ["crown-dci-4x600n", "Crown", "DCi 4|600N BLU-Link Amp", "Amplifiers & Speakers", 2, 720, "AMP RACK", [["BLU-LINK / LAN", "bi", "eth-1g", "RJ45"], ["ANALOG IN 1-4", "in", "analog-line", "Terminal"], ["SPK OUT 1-4", "out", "speaker-hi", "Terminal"], ["AC IN", "in", "ac-20a", "IEC"]]],
  ["powersoft-ottocanali-4k4", "Powersoft", "Ottocanali 4K4 DSP+Dante", "Amplifiers & Speakers", 2, 950, "AMP RACK", [["DANTE PRI/SEC", "in", "dante", "RJ45"], ["ANALOG IN 1-8", "in", "analog-line", "Terminal"], ["SPK OUT 1-8", "out", "speaker-hi", "Terminal"], ["AC IN", "in", "ac-20a", "IEC"]]],
  ["powersoft-x4", "Powersoft", "X4 4-Ch Tour Amp + Dante", "Amplifiers & Speakers", 2, 1800, "AMP RACK", [["DANTE PRI/SEC", "in", "dante", "etherCON"], ["AES3 IN", "in", "aes-ebu", "XLR"], ["NL4 SPK OUT", "out", "speaker-lo", "speakON"], ["3-PHASE AC", "in", "ac-3phase", "PowerCON"]]],
  ["qsc-ad-s6t", "QSC", "AD-S6T Surface Speaker Pair", "Amplifiers & Speakers", 0, 0, "WALL", [["70V/8Ω IN", "in", "speaker-hi", "Terminal"]]],
  ["jbl-control-26ct", "JBL", "Control 26CT Ceiling Speaker", "Amplifiers & Speakers", 0, 0, "CEILING", [["70V/100V IN", "in", "speaker-hi", "Terminal"]]],
  ["shure-mxn5w-c", "Shure", "MXN5W-C PoE Dante Ceiling Spk", "Amplifiers & Speakers", 0, 12, "CEILING", [["DANTE / PoE+", "in", "dante", "RJ45"]]],
  ["d-and-b-y8", "d&b audiotechnik", "Y8 Line Array Module", "Amplifiers & Speakers", 0, 0, "STAGE FLY", [["NL4 IN", "in", "speaker-lo", "speakON"]]],

  ["netgear-m4250-10g2f", "NETGEAR AV", "M4250-10G2F-PoE+ Desktop Sw", "Network & IT", 1, 145, "FOH RACK", [["PoE+ 1-8", "bi", "poe-plus", "RJ45"], ["SFP UPLINK", "bi", "sfp-10g", "SFP+"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["arista-7050sx3", "Arista", "7050SX3-48YC8 10/25/100G Sw", "Network & IT", 1, 350, "CORE RACK", [["10G/25G SFP28", "bi", "sfp-25g", "SFP28"], ["PTP v2 MASTER", "out", "ptp-v2", "RJ45"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["luminex-gigacore-26i", "Luminex", "GigaCore 26i Installed Sw", "Network & IT", 1, 120, "MAIN RACK", [["1GbE PoE+ 1-20", "bi", "poe-plus", "RJ45"], ["SFP+ 1-6", "bi", "sfp-10g", "SFP+"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["cisco-cbs350-24p", "Cisco", "Business 350-24P-4X PoE+", "Network & IT", 1, 210, "IDF RACK", [["1GbE PoE+ 1-24", "bi", "poe-plus", "RJ45"], ["10G SFP+ 1-4", "bi", "sfp-10g", "SFP+"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["peplink-balance-310x", "Peplink", "Balance 310X Dual-WAN LTE/5G", "Network & IT", 1, 30, "CORE RACK", [["WAN 1-2", "in", "wan-uplink", "RJ45"], ["LAN 1-4", "bi", "eth-1g", "RJ45"], ["AC IN", "in", "ac-mains", "IEC"]]],
  ["ubiquiti-u6-pro", "Ubiquiti", "UniFi U6-Pro Wi-Fi 6 AP", "Network & IT", 0, 13, "CEILING", [["PoE+ UPLINK", "bi", "poe-plus", "RJ45"], ["WIFI CLIENT", "bi", "wifi-ap", "RF"]]],

  ["crestron-rmc4", "Crestron", "RMC4 Compact Control Proc", "Control & Lighting", 0, 10, "BEHIND DISP", [["LAN PoE", "bi", "poe-plus", "RJ45"], ["COM RS-232", "bi", "rs232", "Terminal"], ["IR / RELAY", "out", "ir-ctrl", "Terminal"]]],
  ["crestron-din-ap4", "Crestron", "DIN-AP4 DIN-Rail Processor", "Control & Lighting", 0, 18, "LIGHTING PANEL", [["LAN", "bi", "eth-1g", "RJ45"], ["CRESNET", "bi", "crestron-cresnet", "Terminal"], ["DALI / DMX", "out", "dali2", "Terminal"], ["24V DC", "in", "dc-24v", "Terminal"]]],
  ["extron-tlp-pro-1025t", "Extron", "TLP Pro 1025T 10\" TouchPanel", "Control & Lighting", 0, 12, "LECTERN", [["AV LAN PoE", "bi", "poe-plus", "RJ45"]]],
  ["amx-nx-3200", "AMX", "NetLinx NX-3200 Controller", "Control & Lighting", 1, 25, "MAIN RACK", [["LAN", "bi", "eth-1g", "RJ45"], ["RS-232 1-8", "bi", "rs232", "Terminal"], ["RELAY / IO", "out", "gpio", "Terminal"], ["12V DC", "in", "dc-12v", "Terminal"]]],
  ["chamsys-mq70", "ChamSys", "MagicQ MQ70 Lighting Console", "Control & Lighting", 0, 80, "FOH LIGHTING", [["sACN / ARTNET", "out", "sacn-artnet", "etherCON"], ["DMX OUT 1-4", "out", "dmx512", "XLR-5"], ["AC TRUE1", "in", "ac-mains", "PowerCON"]]],
  ["etc-paradigm-acp", "ETC", "Unison Paradigm Arch Processor", "Control & Lighting", 0, 35, "DIMMER RACK", [["sACN / LAN", "bi", "sacn-artnet", "RJ45"], ["DMX OUT", "out", "dmx512", "Terminal"], ["DALI BUS", "out", "dali2", "Terminal"]]],
  ["elgato-streamdeck-xl", "Bitfocus / Elgato", "Stream Deck XL Companion", "Control & Lighting", 0, 4, "PROD DESK", [["USB CTRL", "bi", "usb-data", "USB-C"]]],
  ["bmd-videohub-smart-ctrl", "Blackmagic Design", "Videohub Smart Control Pro", "Control & Lighting", 1, 12, "MAIN RACK", [["LAN PoE", "bi", "poe-plus", "RJ45"], ["12V DC", "in", "dc-12v", "Barrel"]]],

  ["ambient-lockit-acl204", "Ambient", "NanoLockit / ACN Timecode", "Converters & Sync", 0, 4, "CAMERA", [["LTC OUT", "out", "ltc-timecode", "LEMO"], ["USB-C", "in", "usb-pd", "USB-C"]]],
  ["brainstorm-dx16", "Brainstorm", "DXD-16 Universal Master Clock", "Converters & Sync", 1, 35, "CORE RACK", [["GPS / PTP", "in", "ptp-v2", "RJ45"], ["GENLOCK 1-6", "out", "genlock", "BNC"], ["WORD CLOCK 1-6", "out", "wordclock", "BNC"], ["UPS AC", "in", "ups-backup", "IEC"]]],
  ["sonifex-rb-da6", "Sonifex", "Redbox RB-DA6 6-Way Audio DA", "Audio & DSP", 1, 10, "MAIN RACK", [["XLR IN", "in", "analog-line", "XLR"], ["XLR OUT 1-6", "out", "analog-line", "XLR"], ["AC IN", "in", "ac-mains", "IEC"]]],

  ["apc-smx3000rmlv2u", "APC", "Smart-UPS X 3000VA Rack/Tower", "Power & Distribution", 2, 65, "CORE RACK", [["AC 20A/30A IN", "in", "ac-20a", "L5-30P"], ["SNMP LAN", "bi", "mgmt-lan", "RJ45"], ["UPS OUT A/B/C", "out", "ups-backup", "NEMA"]]],
  ["gude-epc-8031", "GUDE", "Expert Power Control 8031 PDU", "Power & Distribution", 1, 8, "MAIN RACK", [["AC IN", "in", "ac-mains", "IEC"], ["LAN MGMT", "bi", "mgmt-lan", "RJ45"], ["SWITCHED OUT 1-8", "out", "ac-mains", "IEC"]]],
  ["middle-atlantic-pdc-915r", "Middle Atlantic", "PDC-915R Compact Rack PDU", "Power & Distribution", 1, 0, "CRED RACK", [["AC 15A IN", "in", "ac-mains", "NEMA"], ["OUTLETS 1-9", "out", "ac-mains", "NEMA"]]],
  ["furman-pl-plus-dmc", "Furman", "PL-PLUS DMC Power Conditioner", "Power & Distribution", 1, 5, "FOH RACK", [["AC 15A IN", "in", "ac-mains", "NEMA"], ["FRONT/REAR OUT", "out", "ac-mains", "NEMA"]]],
  ["neutrik-opticalcon-quad", "Neutrik", "opticalCON QUAD 4-Ch Fiber Patch", "Patch Panels & Wall Plates", 1, 0, "STAGE RACK", [["STAGE FIBER 1-4", "bi", "fiber-sm", "OpticalCON"], ["REAR LC 1-4", "bi", "fiber-sm", "LC"]]],
  ["extron-wp-hdbt-tx", "Extron", "DTP T USW 233 Wall Plate", "Patch Panels & Wall Plates", 0, 10, "WALL BOX", [["HDMI IN", "in", "hdmi-20", "HDMI"], ["VGA IN", "in", "vga-comp", "HD15"], ["DTP OUT", "out", "hdbaset", "RJ45"]]],
  ["ma-rack-brush-1u", "Middle Atlantic", "BR1 1U Brush Cable Pass-Thru", "Rack Accessories", 1, 0, "MAIN RACK", []],
  ["ma-rack-drawer-2u", "Middle Atlantic", "UD2 2U Locking Utility Drawer", "Rack Accessories", 2, 0, "MAIN RACK", []],
];

export const EXTRA_DEVICE_TEMPLATES: DeviceTemplate[] = expand(EXTRA_SPECS);
