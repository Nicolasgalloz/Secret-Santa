export interface Participant {
  id: string;
  name: string;
  phone?: string;
}

export interface ExclusionPair {
  id: string;
  fromId: string;
  toId: string;
  bidirectional: boolean;
}

export interface ForcedAssignment {
  id: string;
  fromId: string;
  toId: string;
}

export interface EventDetails {
  title: string;
  budget: string;
  date: string;
  note: string;
}

export interface DrawAssignment {
  giverId: string;
  giverName: string;
  giverPhone?: string;
  receiverName: string;
  personalToken: string;
  sent: boolean;
}

export interface DrawRecord {
  id: string;
  createdAt: string;
  event: EventDetails;
  assignments: DrawAssignment[];
  groupToken: string;
}

export interface PersonalRevealPayload {
  g: string; // giver name
  r: string; // receiver name
  t?: string; // event title
  b?: string; // budget
  d?: string; // date
  n?: string; // note
}

export interface GroupRevealPayload {
  t?: string; // event title
  b?: string; // budget
  d?: string; // date
  n?: string; // note
  p: Array<[string, string]>; // [giver, receiver] pairs
}
