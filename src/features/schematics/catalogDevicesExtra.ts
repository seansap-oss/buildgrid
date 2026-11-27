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
];

export const EXTRA_DEVICE_TEMPLATES: DeviceTemplate[] = expand(EXTRA_SPECS);
