/**
 * Who is performing repository operations, for audit entries and "collected by"
 * style fields. Set from the session store; the API implementation will derive
 * this from the auth token instead.
 */
export interface Actor {
  id: string;
  name: string;
  role: string;
}

let current: Actor = { id: 'system', name: 'System', role: 'system' };

export function setActor(actor: Actor | null) {
  current = actor ?? { id: 'system', name: 'System', role: 'system' };
}

export function currentActor(): Actor {
  return current;
}
