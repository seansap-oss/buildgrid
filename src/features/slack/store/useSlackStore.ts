"use client";

import { create } from "zustand";
import type {
  SlackAttachment,
  SlackChannel,
  SlackMessage,
  SlackNavSection,
  SlackPoll,
  SlackPresence,
  SlackRightPane,
  SlackUser,
} from "../types";

const STORAGE_KEY = "buildgrid_slack_workspace_v1";

const INITIAL_USERS: SlackUser[] = [
  { id: "u-you", name: "You (Lead)", handle: "you", role: "Lead Architect & AV", color: "#38bdf8", presence: "active", statusEmoji: "🚀", statusText: "Building in Studio" },
  { id: "u-alex", name: "Alex Rivera", handle: "alex", role: "AV Systems Engineer", color: "#60a5fa", presence: "active", statusEmoji: "🎛️", statusText: "Commissioning DSP" },
  { id: "u-priya", name: "Priya Nair", handle: "priya", role: "Interior & CAD Lead", color: "#34d399", presence: "active", statusEmoji: "📐", statusText: "Reviewing Floor Plans" },
  { id: "u-sam", name: "Sam Chen", handle: "sam", role: "Site Installation PM", color: "#fbbf24", presence: "away", statusEmoji: "🏗️", statusText: "On Site — Level 2" },
  { id: "u-maya", name: "Maya Patel", handle: "maya", role: "Procurement & BOQ", color: "#c084fc", presence: "active", statusEmoji: "📦", statusText: "Vendor Quotes" },
];

const INITIAL_CHANNELS: SlackChannel[] = [
  {
    id: "ch-general",
    name: "general",
    kind: "public",
    topic: "Company-wide announcements, milestones & daily standups",
    starred: true,
    unreadCount: 0,
    memberIds: ["u-you", "u-alex", "u-priya", "u-sam", "u-maya"],
    canvasText: "# #general — Project Kickoff Checklist\n- [x] Finalize Ground Floor plan in Flow Editor\n- [x] Export 3D Pavilion from DrawUp\n- [ ] Approve AV Rack 42U power budget\n- [ ] Client walkthrough Friday 3:00 PM",
  },
  {
    id: "ch-av-design",
    name: "av-design",
    kind: "public",
    topic: "Schematics, Dante VLANs, DSP routing & display specs",
    starred: true,
    unreadCount: 0,
    memberIds: ["u-you", "u-alex", "u-priya"],
    canvasText: "# AV Engineering Notes\n- **Primary Dante VLAN**: VLAN 30 (QoS DSCP EF)\n- **Display Wall**: 2x 85\" 4K HDR @ 1.85m AFF\n- **Rack**: 42U Enclosed with UPS redundancy",
  },
  {
    id: "ch-site-install",
    name: "site-install",
    kind: "public",
    topic: "Field photos, cable pulls, rack dressing & punch list",
    unreadCount: 2,
    memberIds: ["u-you", "u-alex", "u-sam"],
    canvasText: "# Site Install Punch List\n- [ ] Label Cat6A runs B01–B24\n- [ ] Verify ceiling speaker backbox clearances",
  },
  {
    id: "ch-procurement",
    name: "procurement",
    kind: "private",
    topic: "PO approvals, lead times & distributor quotes",
    unreadCount: 1,
    memberIds: ["u-you", "u-maya"],
    canvasText: "# Procurement Tracker\n- QSC Core 110f — In Stock\n- Sony 85\" Bravia Pro — ETA Tuesday",
  },
  {
    id: "dm-alex",
    name: "Alex Rivera",
    kind: "dm",
    topic: "Direct message with Alex Rivera",
    unreadCount: 0,
    memberIds: ["u-you", "u-alex"],
    canvasText: "",
  },
  {
    id: "dm-priya",
    name: "Priya Nair",
    kind: "dm",
    topic: "Direct message with Priya Nair",
    unreadCount: 1,
    memberIds: ["u-you", "u-priya"],
    canvasText: "",
  },
  {
    id: "dm-sam",
    name: "Sam Chen",
    kind: "dm",
    topic: "Direct message with Sam Chen",
    unreadCount: 0,
    memberIds: ["u-you", "u-sam"],
    canvasText: "",
  },
];

const INITIAL_MESSAGES: SlackMessage[] = [
  {
    id: "msg-1",
    channelId: "ch-av-design",
    authorId: "u-alex",
    authorName: "Alex Rivera",
    authorColor: "#60a5fa",
    text: "Updated the **Dante Stagebox** routing for Room 06. @priya check the `DSP Mixer` block — PoE+ VLAN 30 is live!",
    timestamp: Date.now() - 3600000 * 3,
    timeLabel: "10:15 AM",
    pinned: true,
    linkedNodeId: "n-dsp",
    linkedNodeLabel: "DSP Mixer",
    reactions: { "👍": ["u-you", "u-priya"], "🔥": ["u-sam"] },
    replies: [
      {
        id: "rep-1",
        authorId: "u-priya",
        authorName: "Priya Nair",
        authorColor: "#34d399",
        text: "Looks super clean! Aligned the Credenza rack cutout in Flow Editor too.",
        timestamp: Date.now() - 3600000 * 2.8,
        timeLabel: "10:18 AM",
        reactions: { "✅": ["u-alex"] },
      },
    ],
  },
  {
    id: "msg-2",
    channelId: "ch-av-design",
    authorId: "u-maya",
    authorName: "Maya Patel",
    authorColor: "#c084fc",
    text: "Which display mounting height should we lock for the Boardroom spec?",
    timestamp: Date.now() - 3600000 * 1.5,
    timeLabel: "11:30 AM",
    poll: {
      question: "Boardroom Dual 85\" Centerline Height",
      options: [
        { id: "opt-1", label: "1.65m AFF (Seated Eye Level)", voterIds: ["u-priya"] },
        { id: "opt-2", label: "1.80m AFF (Conference Sightline)", voterIds: ["u-alex", "u-you"] },
        { id: "opt-3", label: "1.95m AFF (High Credenza)", voterIds: [] },
      ],
    },
    reactions: { "👀": ["u-alex"] },
    replies: [],
  },
  {
    id: "msg-3",
    channelId: "ch-general",
    authorId: "u-priya",
    authorName: "Priya Nair",
    authorColor: "#34d399",
    text: "Team huddle in 10 mins to review Ground Floor furniture & AV rack placement. Jump into **Huddle** whenever ready!",
    timestamp: Date.now() - 3600000 * 2,
    timeLabel: "11:00 AM",
    reactions: { "✅": ["u-you", "u-alex", "u-sam"] },
    replies: [],
  },
  {
    id: "msg-4",
    channelId: "ch-site-install",
    authorId: "u-sam",
    authorName: "Sam Chen",
    authorColor: "#fbbf24",
    text: "Pulled 24x Cat6A shielded runs to the 42U rack location. Ready for termination.",
    timestamp: Date.now() - 3600000,
    timeLabel: "12:05 PM",
    reactions: { "🚀": ["u-you"] },
    replies: [],
  },
  {
    id: "msg-5",
    channelId: "dm-priya",
    authorId: "u-priya",
    authorName: "Priya Nair",
    authorColor: "#34d399",
    text: "Hey! Uploaded the revised 1BR floor plan in Flow Editor — let me know if you want to shift the TV wall by 0.3m.",
    timestamp: Date.now() - 1800000,
    timeLabel: "12:30 PM",
    reactions: {},
    replies: [],
  },
];

export interface SlackStoreState {
  workspaceName: string;
  currentUserId: string;
  users: SlackUser[];
  channels: SlackChannel[];
  messages: SlackMessage[];

  navSection: SlackNavSection;
  activeChannelId: string;
  rightPane: SlackRightPane;
  activeThreadMsgId: string | null;
  searchQuery: string;

  huddleActive: boolean;
  huddleChannelId: string | null;
  huddleMuted: boolean;
  huddleScreenShare: boolean;
  huddleStartedAt: number | null;

  hydrated: boolean;
  hydrate: () => void;

  setNavSection: (s: SlackNavSection) => void;
  setActiveChannel: (channelId: string) => void;
  setRightPane: (pane: SlackRightPane, threadMsgId?: string | null) => void;
  setSearchQuery: (q: string) => void;

  setUserPresence: (presence: SlackPresence, statusEmoji?: string, statusText?: string) => void;
  createChannel: (name: string, kind: "public" | "private", topic: string) => void;
  toggleStarChannel: (channelId: string) => void;
  updateChannelTopic: (channelId: string, topic: string) => void;
  updateChannelCanvas: (channelId: string, canvasText: string) => void;

  sendMessage: (params: {
    channelId: string;
    text: string;
    linkedNodeId?: string;
    linkedNodeLabel?: string;
    attachments?: SlackAttachment[];
    poll?: SlackPoll;
  }) => void;
  editMessage: (msgId: string, text: string) => void;
  deleteMessage: (msgId: string) => void;
  togglePinMessage: (msgId: string) => void;
  toggleBookmarkMessage: (msgId: string) => void;
  toggleReaction: (msgId: string, emoji: string) => void;
  votePoll: (msgId: string, optionId: string) => void;

  sendThreadReply: (msgId: string, text: string, alsoSendToChannel?: boolean) => void;

  toggleHuddle: (channelId?: string) => void;
  toggleHuddleMute: () => void;
  toggleHuddleScreenShare: () => void;
}

function persistState(s: Pick<SlackStoreState, "users" | "channels" | "messages">) {
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    }
  } catch {
    // ignore quota errors
  }
}

export const useSlackStore = create<SlackStoreState>((set, get) => ({
  workspaceName: "BuildGrid Workspace",
  currentUserId: "u-you",
  users: INITIAL_USERS,
  channels: INITIAL_CHANNELS,
  messages: INITIAL_MESSAGES,

  navSection: "home",
  activeChannelId: "ch-av-design",
  rightPane: "none",
  activeThreadMsgId: null,
  searchQuery: "",

  huddleActive: false,
  huddleChannelId: null,
  huddleMuted: false,
  huddleScreenShare: false,
  huddleStartedAt: null,

  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          users: Array.isArray(parsed.users) ? parsed.users : INITIAL_USERS,
          channels: Array.isArray(parsed.channels) ? parsed.channels : INITIAL_CHANNELS,
          messages: Array.isArray(parsed.messages) ? parsed.messages : INITIAL_MESSAGES,
          hydrated: true,
        });
        return;
      }
    } catch {
      // ignore parse errors
    }
    set({ hydrated: true });
  },

  setNavSection: (navSection) => set({ navSection }),

  setActiveChannel: (channelId) =>
    set((s) => {
      const channels = s.channels.map((c) => (c.id === channelId ? { ...c, unreadCount: 0 } : c));
      persistState({ users: s.users, channels, messages: s.messages });
      return {
        activeChannelId: channelId,
        navSection: "home",
        channels,
        rightPane: s.rightPane === "thread" ? "none" : s.rightPane,
      };
    }),

  setRightPane: (rightPane, threadMsgId = null) =>
    set((s) => ({
      rightPane,
      activeThreadMsgId: threadMsgId !== undefined ? threadMsgId : s.activeThreadMsgId,
    })),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setUserPresence: (presence, statusEmoji, statusText) =>
    set((s) => {
      const users = s.users.map((u) =>
        u.id === s.currentUserId
          ? {
              ...u,
              presence,
              statusEmoji: statusEmoji !== undefined ? statusEmoji : u.statusEmoji,
              statusText: statusText !== undefined ? statusText : u.statusText,
            }
          : u
      );
      persistState({ users, channels: s.channels, messages: s.messages });
      return { users };
    }),

  createChannel: (name, kind, topic) => {
    const clean = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!clean) return;
    const ch: SlackChannel = {
      id: `ch-${Date.now().toString(36)}`,
      name: clean,
      kind,
      topic: topic.trim() || `Discussion in #${clean}`,
      unreadCount: 0,
      memberIds: get().users.map((u) => u.id),
      canvasText: `# #${clean} Canvas\nAdd shared notes, specs, and links here.`,
    };
    set((s) => {
      const channels = [...s.channels, ch];
      persistState({ users: s.users, channels, messages: s.messages });
      return { channels, activeChannelId: ch.id, navSection: "home" };
    });
  },

  toggleStarChannel: (channelId) =>
    set((s) => {
      const channels = s.channels.map((c) => (c.id === channelId ? { ...c, starred: !c.starred } : c));
      persistState({ users: s.users, channels, messages: s.messages });
      return { channels };
    }),

  updateChannelTopic: (channelId, topic) =>
    set((s) => {
      const channels = s.channels.map((c) => (c.id === channelId ? { ...c, topic } : c));
      persistState({ users: s.users, channels, messages: s.messages });
      return { channels };
    }),

  updateChannelCanvas: (channelId, canvasText) =>
    set((s) => {
      const channels = s.channels.map((c) => (c.id === channelId ? { ...c, canvasText } : c));
      persistState({ users: s.users, channels, messages: s.messages });
      return { channels };
    }),

  sendMessage: ({ channelId, text, linkedNodeId, linkedNodeLabel, attachments, poll }) => {
    const s = get();
    const me = s.users.find((u) => u.id === s.currentUserId) || s.users[0];
    if (!text.trim() && (!attachments || attachments.length === 0) && !poll) return;

    const msg: SlackMessage = {
      id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      channelId,
      authorId: me.id,
      authorName: me.name,
      authorColor: me.color,
      text: text.trim(),
      timestamp: Date.now(),
      timeLabel: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      linkedNodeId,
      linkedNodeLabel,
      attachments,
      poll,
      reactions: {},
      replies: [],
    };
    const messages = [...s.messages, msg];
    persistState({ users: s.users, channels: s.channels, messages });
    set({ messages });
  },

  editMessage: (msgId, text) =>
    set((s) => {
      const messages = s.messages.map((m) => (m.id === msgId ? { ...m, text, edited: true } : m));
      persistState({ users: s.users, channels: s.channels, messages });
      return { messages };
    }),

  deleteMessage: (msgId) =>
    set((s) => {
      const messages = s.messages.filter((m) => m.id !== msgId);
      persistState({ users: s.users, channels: s.channels, messages });
      return {
        messages,
        rightPane: s.activeThreadMsgId === msgId ? "none" : s.rightPane,
        activeThreadMsgId: s.activeThreadMsgId === msgId ? null : s.activeThreadMsgId,
      };
    }),

  togglePinMessage: (msgId) =>
    set((s) => {
      const messages = s.messages.map((m) => (m.id === msgId ? { ...m, pinned: !m.pinned } : m));
      persistState({ users: s.users, channels: s.channels, messages });
      return { messages };
    }),

  toggleBookmarkMessage: (msgId) =>
    set((s) => {
      const messages = s.messages.map((m) => (m.id === msgId ? { ...m, bookmarked: !m.bookmarked } : m));
      persistState({ users: s.users, channels: s.channels, messages });
      return { messages };
    }),

  toggleReaction: (msgId, emoji) =>
    set((s) => {
      const uid = s.currentUserId;
      const messages = s.messages.map((m) => {
        if (m.id !== msgId) return m;
        const existing = m.reactions[emoji] || [];
        const has = existing.includes(uid);
        const nextList = has ? existing.filter((x) => x !== uid) : [...existing, uid];
        const nextReactions = { ...m.reactions };
        if (nextList.length === 0) delete nextReactions[emoji];
        else nextReactions[emoji] = nextList;
        return { ...m, reactions: nextReactions };
      });
      persistState({ users: s.users, channels: s.channels, messages });
      return { messages };
    }),

  votePoll: (msgId, optionId) =>
    set((s) => {
      const uid = s.currentUserId;
      const messages = s.messages.map((m) => {
        if (m.id !== msgId || !m.poll) return m;
        return {
          ...m,
          poll: {
            ...m.poll,
            options: m.poll.options.map((opt) => {
              const cleaned = opt.voterIds.filter((id) => id !== uid);
              return opt.id === optionId ? { ...opt, voterIds: [...cleaned, uid] } : { ...opt, voterIds: cleaned };
            }),
          },
        };
      });
      persistState({ users: s.users, channels: s.channels, messages });
      return { messages };
    }),

  sendThreadReply: (msgId, text, alsoSendToChannel = false) => {
    const s = get();
    if (!text.trim()) return;
    const me = s.users.find((u) => u.id === s.currentUserId) || s.users[0];
    const reply = {
      id: `rep-${Date.now().toString(36)}`,
      authorId: me.id,
      authorName: me.name,
      authorColor: me.color,
      text: text.trim(),
      timestamp: Date.now(),
      timeLabel: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      reactions: {},
    };
    let messages = s.messages.map((m) => (m.id === msgId ? { ...m, replies: [...m.replies, reply] } : m));
    if (alsoSendToChannel) {
      const parent = s.messages.find((m) => m.id === msgId);
      if (parent) {
        messages = [
          ...messages,
          {
            id: `msg-${Date.now().toString(36)}-bc`,
            channelId: parent.channelId,
            authorId: me.id,
            authorName: me.name,
            authorColor: me.color,
            text: `Replied to a thread: ${text.trim()}`,
            timestamp: Date.now(),
            timeLabel: reply.timeLabel,
            reactions: {},
            replies: [],
          },
        ];
      }
    }
    persistState({ users: s.users, channels: s.channels, messages });
    set({ messages });
  },

  toggleHuddle: (channelId) =>
    set((s) => {
      const targetCh = channelId || s.activeChannelId;
      if (s.huddleActive && s.huddleChannelId === targetCh) {
        return { huddleActive: false, huddleChannelId: null, huddleStartedAt: null, huddleScreenShare: false };
      }
      return {
        huddleActive: true,
        huddleChannelId: targetCh,
        huddleMuted: false,
        huddleScreenShare: false,
        huddleStartedAt: Date.now(),
      };
    }),

  toggleHuddleMute: () => set((s) => ({ huddleMuted: !s.huddleMuted })),
  toggleHuddleScreenShare: () => set((s) => ({ huddleScreenShare: !s.huddleScreenShare })),
}));
