export type SlackPresence = "active" | "away" | "dnd";

export interface SlackUser {
  id: string;
  name: string;
  handle: string;
  role: string;
  color: string;
  presence: SlackPresence;
  statusEmoji?: string;
  statusText?: string;
}

export interface SlackChannel {
  id: string;
  name: string;
  kind: "public" | "private" | "dm";
  topic: string;
  starred?: boolean;
  unreadCount: number;
  memberIds: string[];
  canvasText: string;
}

export interface SlackAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface SlackPoll {
  question: string;
  options: { id: string; label: string; voterIds: string[] }[];
}

export interface SlackReply {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  text: string;
  timestamp: number;
  timeLabel: string;
  reactions: Record<string, string[]>; // emoji -> userIds
}

export interface SlackMessage {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  text: string;
  timestamp: number;
  timeLabel: string;
  edited?: boolean;
  pinned?: boolean;
  bookmarked?: boolean;
  linkedNodeId?: string;
  linkedNodeLabel?: string;
  attachments?: SlackAttachment[];
  poll?: SlackPoll;
  reactions: Record<string, string[]>; // emoji -> userIds
  replies: SlackReply[];
}

export type SlackNavSection = "home" | "dms" | "activity" | "later" | "files";
export type SlackRightPane = "none" | "thread" | "canvas" | "details" | "search";
