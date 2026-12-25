    const PERSONA_CALL_EXTENSIONS_KEY = 'dsh.persona-call.extensions.v1'
    const MAX_EXTENSION = 9999
    const MAX_DIAL_DIGITS = 4
    const MAX_DIAL_QUERY_DIGITS = 12
    const SETTINGS_DOCK_MIN_WIDTH = 860
    const COMPACT_HEIGHT_MAX = 900
    const NARROW_WIDTH_MAX = 540
    const KEYPAD_ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['*', '0', '#']]
    const KEYPAD_LETTERS = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' }

    function emptyExtensionBook() {
      return { next: 1, byId: {} }
    }

    /**
     * DSH's main pane is not the full browser viewport. These modes come from
     * the pane's actual client box, never from 100vw/100vh or window.outerWidth.
     * Unknown/zero measurements use the safest compact, single-column layout.
     */
    function layoutFor(width, height) {
      const w = Number.isFinite(width) && width > 0 ? width : 0
      const h = Number.isFinite(height) && height > 0 ? height : 0
      return {
        compactSettings: w === 0 || w < SETTINGS_DOCK_MIN_WIDTH,
        narrow: w === 0 || w <= NARROW_WIDTH_MAX,
        short: h === 0 || h <= COMPACT_HEIGHT_MAX,
      }
    }

    function isPersonaId(value) {
      return typeof value === 'string' && value.length > 0 && value.length <= 200 && !/[\u0000-\u001f\u007f]/u.test(value)
    }

    function normalizeExtensionBook(value) {
      const byId = {}
      const used = new Set()
      if (value !== null && typeof value === 'object' && !Array.isArray(value)
        && value.byId !== null && typeof value.byId === 'object' && !Array.isArray(value.byId)) {
        for (const id of Object.keys(value.byId).sort()) {
          const code = value.byId[id]
          if (!isPersonaId(id) || !Number.isInteger(code) || code < 1 || code > MAX_EXTENSION || used.has(code)) continue
          byId[id] = code
          used.add(code)
        }
      }
      const highest = used.size === 0 ? 0 : Math.max(...used)
      let next = Number.isInteger(value?.next) && value.next >= 1 ? value.next : highest + 1
      next = Math.max(next, highest + 1)
      if (next > MAX_EXTENSION + 1) next = MAX_EXTENSION + 1
      return { next, byId }
    }

    function sameExtensionBook(left, right) {
      return left.next === right.next && JSON.stringify(left.byId) === JSON.stringify(right.byId)
    }

    function readExtensionBook(storage) {
      try {
        const raw = storage?.getItem?.(PERSONA_CALL_EXTENSIONS_KEY)
        if (typeof raw === 'string') return normalizeExtensionBook(JSON.parse(raw))
      } catch { /* invalid or unavailable storage starts with an empty local book */ }
      return emptyExtensionBook()
    }

    function writeExtensionBook(storage, book) {
      try {
        storage?.setItem?.(PERSONA_CALL_EXTENSIONS_KEY, JSON.stringify(normalizeExtensionBook(book)))
        return true
      } catch {
        return false
      }
    }

    /**
     * Keep existing codes stable, give new roles the next numbers, and drop
     * removed roles without ever lowering the high-water mark. A later role
     * must not inherit a dialled number just because an earlier one was deleted.
     */
    function allocateExtensions(book, personaIds) {
      const current = normalizeExtensionBook(book)
      const wanted = []
      const seen = new Set()
      for (const id of Array.isArray(personaIds) ? personaIds : []) {
        if (isPersonaId(id) && !seen.has(id)) { wanted.push(id); seen.add(id) }
      }
      const byId = {}
      const used = new Set()
      for (const id of wanted) {
        if (Object.hasOwn(current.byId, id)) {
          byId[id] = current.byId[id]
          used.add(current.byId[id])
        }
      }
      let next = Math.max(current.next, ...(used.size === 0 ? [1] : [...used].map(code => code + 1)))
      for (const id of wanted) {
        if (Object.hasOwn(byId, id)) continue
        while (next <= MAX_EXTENSION && used.has(next)) next += 1
        if (next > MAX_EXTENSION) break
        byId[id] = next
        used.add(next)
        next += 1
      }
      if (next > MAX_EXTENSION + 1) next = MAX_EXTENSION + 1
      const result = { next, byId }
      return { book: result, changed: !sameExtensionBook(current, result) }
    }

    function extensionCodeFor(book, id) {
      const code = book?.byId?.[id]
      return Number.isInteger(code) ? String(code) : ''
    }

    function resolveExtensionCode(input, book, personas) {
      if (typeof input !== 'string' || !/^\d{1,4}$/u.test(input)) return null
      if (input === '0') return { kind: 'local', personaId: '' }
      if (input[0] === '0') return null
      const code = Number(input)
      const id = Object.keys(book?.byId ?? {}).find(key => book.byId[key] === code)
      if (id === undefined) return null
      const persona = (Array.isArray(personas) ? personas : []).find(item => item?.id === id)
      return persona ? { kind: 'workbench', personaId: id, persona } : null
    }

    /** Stable, read-only contact view over the same local book and workbench list. */
    function buildContactDirectory(book, personas, localProfile) {
      const localName = typeof localProfile?.name === 'string' && localProfile.name.trim().length > 0
        ? localProfile.name.trim() : DEFAULT_PROFILE.name
      const contacts = [{
        key: 'local', id: '', name: localName, extension: '0', source: 'local', revision: null,
      }]
      const seen = new Set()
      for (const persona of Array.isArray(personas) ? personas : []) {
        if (!isPersonaId(persona?.id) || seen.has(persona.id)) continue
        seen.add(persona.id)
        const extension = extensionCodeFor(book, persona.id)
        contacts.push({
          key: persona.id,
          id: persona.id,
          name: typeof persona.name === 'string' && persona.name.trim().length > 0 ? persona.name.trim() : persona.id,
          extension,
          source: 'workbench',
          revision: Number.isFinite(persona.revision) ? persona.revision : null,
        })
      }
      return contacts.sort((left, right) => {
        if (left.source !== right.source) return left.source === 'local' ? -1 : 1
        const leftCode = left.extension === '' ? Number.POSITIVE_INFINITY : Number(left.extension)
        const rightCode = right.extension === '' ? Number.POSITIVE_INFINITY : Number(right.extension)
        if (leftCode !== rightCode) return leftCode - rightCode
        return left.name.localeCompare(right.name)
      })
    }

    function appendKeypadInput(current, key) {
      if (typeof current !== 'string' || !/^[0-9*#]*$/u.test(current)) return ''
      if (typeof key !== 'string' || !/^[0-9*#]$/u.test(key)) return current
      if (current.length >= MAX_KEYPAD_INPUT_CHARS) return current
      return current + key
    }

    function backspaceKeypadInput(current) {
      return typeof current === 'string' ? current.slice(0, -1) : ''
    }

    function appendDialQuery(current, key) {
      if (typeof current !== 'string' || !/^[0-9]*$/u.test(current)) return ''
      if (typeof key !== 'string' || !/^[0-9]$/u.test(key)) return current
      if (current.length >= MAX_DIAL_QUERY_DIGITS) return current
      return current + key
    }
