// Joins a noun and what describes it: the noun comes first in Portuguese, and the word after it follows its gender. "Pá*" is feminine, "Louco/a" has two endings.
export const ad = (n, a) => { const f = n.endsWith('*'); return (f ? n.slice(0, -1) : n) + ' ' + a.replace(/([^\s/]+)\/([^\s/]+)/g, (_, m, w) => (!f ? m : w.length > 1 ? w : m.endsWith('o') ? m.slice(0, -1) + w : m + w)); };
