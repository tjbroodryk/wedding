/** Whether every word searched for is somewhere in a person's name or nickname. */
export function matchesName(
  { name, nickname }: { name: string; nickname: string | null },
  search: string,
): boolean {
  const names = simplify(`${name} ${nickname ?? ""}`);
  return simplify(search)
    .split(/\s+/)
    .every((word) => names.includes(word));
}

/** Lets "Zoe" find "Zoë". */
const simplify = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
