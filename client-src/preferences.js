    const PERSONA_CALL_PROFILE_KEY = 'dsh.persona-call.profile.v1'
    const PERSONA_CALL_SELECTED_PERSONA_KEY = 'dsh.persona-call.selected-persona.v1'
    const PERSONA_CALL_GREETING_KEY = 'dsh.persona-call.greeting.v2'
    const PERSONA_CALL_GREETING_LEGACY_KEY = 'dsh.persona-call.greeting.v1'
    const MAX_GREETING_LINES = 32

    function greetingLine(value) {
      const line = typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : ''
      return Array.from(line).slice(0, MAX_GREETING_CHARS).join('')
    }

    function greetingKeyFor(personaId) {
      return typeof personaId === 'string' && personaId.length > 0 ? `persona:${personaId}` : 'local'
    }

    function normalizeGreetingSettings(value) {
      const result = { version: 2, enabled: false, mode: 'preset', lines: {} }
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return result
      result.enabled = value.enabled === true
      result.mode = value.mode === 'generated' ? 'generated' : 'preset'
      if (value.version === 2 && value.lines !== null && typeof value.lines === 'object' && !Array.isArray(value.lines)) {
        for (const key of Object.keys(value.lines).sort()) {
          if (!(key === 'local' || /^persona:[^\u0000-\u001f\u007f]{1,200}$/u.test(key))) continue
          const line = greetingLine(value.lines[key])
          if (line.length === 0) continue
          result.lines[key] = line
          if (Object.keys(result.lines).length >= MAX_GREETING_LINES) break
        }
      } else if (typeof value.line === 'string') {
        const line = greetingLine(value.line)
        if (line.length > 0) result.lines.local = line
      }
      return result
    }

    function readGreetingSettings(storage) {
      for (const key of [PERSONA_CALL_GREETING_KEY, PERSONA_CALL_GREETING_LEGACY_KEY]) {
        try {
          const raw = storage?.getItem?.(key)
          if (typeof raw === 'string' && raw.length > 0 && raw.length <= 32768) return normalizeGreetingSettings(JSON.parse(raw))
        } catch { /* try the next representation or fall back to greeting off */ }
      }
      return normalizeGreetingSettings(null)
    }

    function writeGreetingSettings(storage, value) {
      try {
        storage?.setItem?.(PERSONA_CALL_GREETING_KEY, JSON.stringify(normalizeGreetingSettings(value)))
        return true
      } catch {
        return false
      }
    }

    function readPersonaCallProfile(storage) {
      try {
        const raw = storage?.getItem?.(PERSONA_CALL_PROFILE_KEY)
        if (typeof raw === 'string') {
          const parsed = normalizeProfile(JSON.parse(raw))
          if (parsed !== null) return parsed
        }
      } catch { /* invalid or unavailable storage falls back to the starter profile */ }
      return { ...DEFAULT_PROFILE }
    }

    function writePersonaCallProfile(storage, profile) {
      const normalized = normalizeProfile(profile)
      if (normalized === null) return false
      try {
        storage?.setItem?.(PERSONA_CALL_PROFILE_KEY, JSON.stringify(normalized))
        return true
      } catch {
        return false
      }
    }

    function readSelectedWorkbenchPersonaId(storage) {
      try {
        const raw = storage?.getItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY)
        if (typeof raw === 'string' && raw.length > 0 && raw.length <= 200 && !/[\u0000-\u001f\u007f]/u.test(raw)) return raw
      } catch { /* unavailable storage simply starts with the local quick persona */ }
      return ''
    }

    function writeSelectedWorkbenchPersonaId(storage, id) {
      try {
        if (typeof id !== 'string' || id.length === 0) storage?.removeItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY)
        else storage?.setItem?.(PERSONA_CALL_SELECTED_PERSONA_KEY, id)
        return true
      } catch {
        return false
      }
    }
