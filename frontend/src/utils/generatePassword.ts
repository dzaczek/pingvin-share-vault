const CHARSETS = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*",
};

function randomIndex(n: number): number {
  const limit = 2 ** 32 - (2 ** 32 % n);
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

export function generatePassword() {
  const sets = Object.values(CHARSETS);
  const length = 20;
  const all = sets.join("");
  // Re-roll until every enabled set is represented, keeping the output uniform.
  for (;;) {
    let password = "";
    for (let i = 0; i < length; i++) password += all[randomIndex(all.length)];
    if (sets.every((set) => [...password].some((c) => set.includes(c))))
      return password;
  }
}
