    const T9_DIGIT_BY_LETTER = {
      a: '2', b: '2', c: '2', d: '3', e: '3', f: '3',
      g: '4', h: '4', i: '4', j: '5', k: '5', l: '5',
      m: '6', n: '6', o: '6', p: '7', q: '7', r: '7', s: '7',
      t: '8', u: '8', v: '8', w: '9', x: '9', y: '9', z: '9',
    }

    function latinT9(value) {
      return Array.from(String(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/gu, ''))
        .map(letter => T9_DIGIT_BY_LETTER[letter] ?? '').join('')
    }

    function t9KeysFromLetters(fullLetters, initialLetters) {
      return { fullDigits: latinT9(fullLetters), initialsDigits: latinT9(initialLetters) }
    }

    function latinT9Variant(name) {
      const text = String(name).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/gu, '')
      const words = text.split(/[^a-z]+/u).filter(Boolean)
      return t9KeysFromLetters(words.join(''), words.map(word => word[0]).join(''))
    }

    function tokensToT9Variant(tokens) {
      const parts = Array.isArray(tokens) ? tokens : []
      const full = []
      const initials = []
      for (const token of parts) {
        const text = String(token).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/gu, '').replace(/ü/gu, 'v')
        const words = text.split(/[^a-z]+/u).filter(Boolean)
        if (words.length === 0) continue
        full.push(words.join(''))
        for (const word of words) initials.push(word[0])
      }
      return t9KeysFromLetters(full.join(''), initials.join(''))
    }

    function pinyinT9Variants(name, pinyinApi) {
      if (!pinyinApi || typeof pinyinApi.pinyin !== 'function') return []
      const variants = []
      const options = [
        { toneType: 'none', type: 'array', v: true, nonZh: 'consecutive', mode: 'surname' },
        { toneType: 'none', type: 'array', v: true, nonZh: 'consecutive' },
      ]
      for (const option of options) {
        try {
          const tokens = pinyinApi.pinyin(name, option)
          const variant = tokensToT9Variant(tokens)
          if (variant.fullDigits !== '' || variant.initialsDigits !== '') variants.push(variant)
        } catch { /* the direct Latin fallback stays available */ }
      }
      return variants
    }

    /**
     * Build an in-memory search index only for callable contacts. pinyinApi is
     * injectable so the missing-library path is testable; production passes the
     * pinned, locally bundled pinyin-pro export. No audio/text leaves this code.
     */
    function buildT9Index(contacts, pinyinApi = pinyinPro) {
      const index = []
      for (const contact of Array.isArray(contacts) ? contacts : []) {
        if (!contact || contact.extension === '' || typeof contact.name !== 'string') continue
        const name = contact.name.normalize('NFC')
        const variants = [latinT9Variant(name)]
        if (/\p{Script=Han}/u.test(name)) variants.push(...pinyinT9Variants(name, pinyinApi))
        const unique = new Map()
        for (const variant of variants) {
          if (variant.fullDigits === '' && variant.initialsDigits === '') continue
          unique.set(`${variant.fullDigits}|${variant.initialsDigits}`, variant)
        }
        if (unique.size > 0) index.push({ contact, variants: [...unique.values()] })
      }
      return index
    }

    function t9Suggestions(index, query, limit = 8) {
      if (typeof query !== 'string' || !/^\d+$/u.test(query)) return []
      const ranked = []
      for (const entry of Array.isArray(index) ? index : []) {
        let rank = null
        for (const variant of entry.variants) {
          if (variant.initialsDigits.startsWith(query)) rank = rank === null ? 0 : Math.min(rank, 0)
          else if (variant.fullDigits.startsWith(query)) rank = rank === null ? 1 : Math.min(rank, 1)
        }
        if (rank !== null) ranked.push({ rank, order: ranked.length, contact: entry.contact })
      }
      ranked.sort((left, right) => left.rank - right.rank || left.order - right.order)
      return ranked.slice(0, limit).map(item => item.contact)
    }
