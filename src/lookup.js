// Index des réservations : évite de reparcourir des milliers de lignes pour chaque case du planning.
// Calculé une seule fois par tableau (WeakMap) : un tableau modifié est réindexé automatiquement.
const cache = new WeakMap()
const NONE = []

function index(list, key) {
  let m = cache.get(list)
  if (!m) {
    m = new Map()
    for (const x of list) {
      const k = key(x), l = m.get(k)
      if (l) l.push(x)
      else m.set(k, [x])
    }
    cache.set(list, m)
  }
  return m
}

export const slotsAt = (slots, room, day) => index(slots, (s) => s.room + '|' + s.from).get(room + '|' + day) || NONE
export const resasOf = (resas, room) => index(resas, (r) => r.room).get(room) || NONE
