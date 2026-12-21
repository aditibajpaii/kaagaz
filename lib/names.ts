export type SameChild = { centre: string; names: [string, string] };

export function normalise(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length]!;
}

export function closeNames(first: string, second: string): boolean {
  const a = normalise(first);
  const b = normalise(second);
  return a === b || (a.split(" ").at(-1) === b.split(" ").at(-1) && distance(a, b) <= 2);
}

export function similarNames(namesByCentre: Map<string, Set<string>>): SameChild[] {
  const pairs: SameChild[] = [];
  for (const [centre, names] of namesByCentre) {
    const list = [...names].sort();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (normalise(list[i]!) !== normalise(list[j]!) && closeNames(list[i]!, list[j]!)) {
          pairs.push({ centre, names: [list[i]!, list[j]!] });
        }
      }
    }
  }
  return pairs;
}

export function pairKey(pair: SameChild): string {
  return `${pair.centre}:${pair.names.join("|")}`;
}

export function canonicalName(centre: string, name: string, merged: SameChild[]): string {
  const hit = merged.find((pair) => pair.centre === centre && pair.names.includes(name));
  return normalise(hit ? hit.names[0] : name);
}
