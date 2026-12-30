import type { Schemas } from "./schema-types";

/** The research network part of the API: services/api/.../network/NetworkDtos.java and collaboration/WorkspaceTools.java. */
export type PostKind = "QUESTION" | "DISCUSSION" | "UPDATE" | "PAPER";
export type OpportunityKind = "INTERNSHIP" | "JOB" | "COLLABORATION" | "PROBLEM" | "HACKATHON" | "COMPETITION" | "CONFERENCE" | "TRAINING" | "ANNOUNCEMENT";
export type PaperKind = "PAPER" | "REVIEW" | "CONFERENCE" | "ARTICLE" | "REPORT" | "OTHER";
export type Page<T> = { items: T[]; page: number; hasMore: boolean };

export type Community = { id: string; slug: string; name: string; description: string; fieldSlug?: string; members: number; posts: number; joined: boolean };
export type PostCard = { id: string; communitySlug: string; communityName: string; kind: PostKind; title: string; body: string; link: string; authorId: string; authorName: string; votes: number; comments: number; voted: boolean; mine: boolean; createdAt: string };
export type Comment = { id: string; authorId: string; authorName: string; body: string; votes: number; voted: boolean; mine: boolean; createdAt: string };
export type PostView = { post: PostCard; comments: Comment[] };
export type Opportunity = { id: string; kind: OpportunityKind; title: string; body: string; location: string; link: string; closesOn?: string; fieldName?: string; orgSlug: string; orgName: string; skills: string[]; interested: boolean; canManage: boolean; interestedCount?: number; createdAt: string };
export type Interest = { userId: string; name: string; message: string; createdAt: string };
export type OrgNetwork = { followers: number; following: boolean; fields: Schemas["Named"][] };
export type Notice = { id: string; kind: string; actorName?: string; subject: string; path: string; read: boolean; createdAt: string };
export type Notices = { unread: number; items: Notice[] };
export type FeedItem = { type: "POST" | "OPPORTUNITY" | "PROJECT" | "PAPER"; id: string; kind: string; title: string; body: string; link: string; path: string; byName?: string; bySource?: string; sourcePath?: string; createdAt: string };
export type Paper = { id: string; title: string; authors: string; venue: string; year?: number; url?: string; kind: PaperKind; summary: string; memberId: string; memberName: string };
export type Found = { people: Schemas["MemberCard"][]; projects: Schemas["ProjectCard"][]; papers: Paper[]; organisations: Schemas["OrgCard"][]; opportunities: Opportunity[]; posts: PostCard[] };
export type Task = { id: string; title: string; assigneeId?: string; assigneeName?: string; dueOn?: string; done: boolean };
export type Note = { id: string; title: string; body: string; editorName?: string; updatedAt: string; version: number };
export type FileView = { id: string; name: string; size: number; uploaderName?: string; mine: boolean; createdAt: string };
export type Tools = { tasks: Task[]; notes: Note[]; files: FileView[] };

/** In giving order, the reader first: each gives `skill` to the next, and the last gives to the reader. */
export type Seat = { id: string; name: string; headline: string; skill: string; joined: boolean };
export type Circle = { id?: string; status: "SUGGESTED" | "OPEN" | "CLOSED"; seats: Seat[]; workspaceId?: string; createdAt?: string };
export type Circles = { open: Circle[]; suggested: Circle[] };
