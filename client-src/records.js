    const CALL_RECORDS_KEY = 'dsh.persona-call.records.v1'

    function normalizeIsoTime(value, fallback) {
      if (typeof value === 'string' && value.length > 0 && value.length <= 64) {
        const time = Date.parse(value)
        if (Number.isFinite(time)) return new Date(time).toISOString()
      }
      return fallback
    }

    function normalizeRecordTitle(value) {
      if (typeof value !== 'string') return null
      const title = value.replace(/\s+/gu, ' ').trim()
      if (title.length === 0) return null
      return Array.from(title).slice(0, MAX_RECORD_TITLE_CHARS).join('')
    }

    function effectiveRecordTitle(record) {
      return normalizeRecordTitle(record?.title) ?? (typeof record?.personaName === 'string' && record.personaName.length > 0 ? record.personaName : '角色')
    }

    function recordId() {
      return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`
    }

    /** Only complete user/assistant pairs from the live call become a saveable draft. */
    function completeRecordMessages(messages) {
      const pairs = []
      if (!Array.isArray(messages)) return pairs
      const first = messages[0]
      const opening = first?.role === 'assistant' && first.opening === true && first.status === 'done' && typeof first.text === 'string'
        ? { role: 'assistant', text: first.text, citations: normalizeSources(first.citations) }
        : null
      for (let i = opening === null ? 0 : 1; i < messages.length;) {
        const user = messages[i]
        const assistant = messages[i + 1]
        if (user?.role === 'user' && assistant?.role === 'assistant' && user.status === 'done' && assistant.status === 'done'
          && typeof user.text === 'string' && typeof assistant.text === 'string') {
          pairs.push({ role: 'user', text: user.text })
          pairs.push({ role: 'assistant', text: assistant.text, citations: normalizeSources(assistant.citations) })
          i += 2
        } else {
          i += 1
        }
      }
      if (pairs.length === 0) return null
      return normalizeRecordMessages(opening === null ? pairs : [opening, ...pairs])
    }

    function normalizePersonaSource(value) {
      if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return null
      const id = value.id.trim().slice(0, 80)
      const name = value.name.replace(/\s+/gu, ' ').trim().slice(0, MAX_PROFILE_NAME)
      const revision = Number(value.revision)
      if (id.length === 0 || name.length === 0 || !Number.isInteger(revision) || revision < 1) return null
      return { id, name, revision }
    }

    function createCallRecord({ profileName, voice, lookup, messages, startedAt, endedAt, personaSource = null }) {
      const normalizedMessages = completeRecordMessages(messages)
      if (normalizedMessages === null) return null
      const name = typeof profileName === 'string' ? profileName.replace(/\s+/gu, ' ').trim().slice(0, MAX_PROFILE_NAME) : ''
      const ended = normalizeIsoTime(endedAt, new Date().toISOString())
      const started = normalizeIsoTime(startedAt, ended)
      return {
        schema: 1,
        id: recordId(),
        title: null,
        personaName: name || '角色',
        voice: normalizeVoice(voice) ?? DEFAULT_VOICE,
        lookup: lookup === true,
        personaSource: normalizePersonaSource(personaSource),
        startedAt: started,
        endedAt: ended,
        savedAt: null,
        summary: null,
        summaryAt: null,
        messages: normalizedMessages,
      }
    }

    function normalizeStoredRecord(value) {
      if (!isRecord(value)) return null
      const messages = normalizeRecordMessages(value.messages)
      if (messages === null) return null
      if (typeof value.id !== 'string' || value.id.length === 0 || value.id.length > 80) return null
      const ended = normalizeIsoTime(value.endedAt, null)
      if (ended === null) return null
      const saved = normalizeIsoTime(value.savedAt, ended)
      const name = typeof value.personaName === 'string' ? value.personaName.replace(/\s+/gu, ' ').trim().slice(0, MAX_PROFILE_NAME) : ''
      const summary = value.summary === null || value.summary === undefined ? null : normalizeSummaryText(value.summary)
      const title = normalizeRecordTitle(value.title)
      const personaName = name || '角色'
      return {
        schema: 1,
        id: value.id,
        title: title === personaName ? null : title,
        personaName,
        voice: normalizeVoice(value.voice) ?? DEFAULT_VOICE,
        lookup: value.lookup === true,
        personaSource: normalizePersonaSource(value.personaSource),
        startedAt: normalizeIsoTime(value.startedAt, ended),
        endedAt: ended,
        savedAt: saved,
        summary,
        summaryAt: summary === null ? null : normalizeIsoTime(value.summaryAt, saved),
        messages,
      }
    }

    function normalizeSearchText(value) {
      return String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim()
    }

    function recordSearchText(record) {
      const parts = [effectiveRecordTitle(record), record?.personaName]
      if (typeof record?.summary === 'string') parts.push(record.summary)
      for (const message of Array.isArray(record?.messages) ? record.messages : []) {
        if (typeof message?.text === 'string') parts.push(message.text)
        for (const source of Array.isArray(message?.citations) ? message.citations : []) {
          if (typeof source?.title === 'string') parts.push(source.title)
        }
      }
      return normalizeSearchText(parts.filter(part => typeof part === 'string').join('\n'))
    }

    function filterCallRecords(records, query) {
      if (!Array.isArray(records)) return []
      const tokens = normalizeSearchText(query).split(' ').filter(Boolean)
      if (tokens.length === 0) return records.slice()
      return records.filter(record => {
        const haystack = recordSearchText(record)
        return tokens.every(token => haystack.includes(token))
      })
    }

    function renameCallRecord(records, id, value) {
      if (!Array.isArray(records)) return null
      const title = normalizeRecordTitle(value)
      let found = false
      const nextRecords = records.map(record => {
        if (record.id !== id) return record
        found = true
        const nextTitle = title === null || title === record.personaName ? null : title
        return record.title === nextTitle ? record : { ...record, title: nextTitle }
      })
      return found ? nextRecords : null
    }

    function saveRecordSummary(records, id, summary, summaryAt) {
      if (!Array.isArray(records) || typeof summary !== 'string') return null
      let found = false
      const next = records.map(record => {
        if (record.id !== id) return record
        found = true
        return { ...record, summary, summaryAt: normalizeIsoTime(summaryAt, new Date().toISOString()) }
      })
      return found ? next : null
    }

    function normalizeBackupRecord(value) {
      const record = normalizeStoredRecord(value)
      return record === null ? null : { ...record, title: normalizeRecordTitle(record.title) }
    }

    const CALL_RECORD_BACKUP_FORMAT = 'dsh-persona-call.records'
    const CALL_RECORD_BACKUP_VERSION = 1

    function createRecordBackup(records, now = new Date().toISOString()) {
      if (!Array.isArray(records) || records.length === 0 || records.length > MAX_SAVED_RECORDS) return null
      const normalized = []
      const seen = new Set()
      for (const item of records) {
        const record = normalizeBackupRecord(item)
        if (record === null || seen.has(record.id)) return null
        seen.add(record.id)
        normalized.push(record)
      }
      return {
        format: CALL_RECORD_BACKUP_FORMAT,
        version: CALL_RECORD_BACKUP_VERSION,
        exportedAt: normalizeIsoTime(now, new Date().toISOString()),
        records: normalized,
      }
    }

    function serializeRecordBackup(records, now) {
      const backup = createRecordBackup(records, now)
      return backup === null ? null : JSON.stringify(backup, null, 2)
    }

    function parseRecordBackup(text) {
      if (typeof text !== 'string') return { ok: false, reason: 'invalid-json' }
      if (new TextEncoder().encode(text).byteLength > MAX_RECORD_BACKUP_BYTES) return { ok: false, reason: 'too-large' }
      let parsed
      try { parsed = JSON.parse(text) } catch { return { ok: false, reason: 'invalid-json' } }
      if (!isRecord(parsed) || parsed.format !== CALL_RECORD_BACKUP_FORMAT) return { ok: false, reason: 'format' }
      if (parsed.version !== CALL_RECORD_BACKUP_VERSION) return { ok: false, reason: 'version' }
      if (!Array.isArray(parsed.records)) return { ok: false, reason: 'records' }
      if (parsed.records.length === 0) return { ok: false, reason: 'empty' }
      if (parsed.records.length > MAX_SAVED_RECORDS) return { ok: false, reason: 'too-many' }
      const records = []
      const seen = new Set()
      for (const item of parsed.records) {
        const record = normalizeBackupRecord(item)
        if (record === null) return { ok: false, reason: 'record' }
        if (seen.has(record.id)) return { ok: false, reason: 'duplicate-id' }
        seen.add(record.id)
        records.push(record)
      }
      return {
        ok: true,
        backup: {
          format: CALL_RECORD_BACKUP_FORMAT,
          version: CALL_RECORD_BACKUP_VERSION,
          exportedAt: normalizeIsoTime(parsed.exportedAt, null),
          records,
        },
      }
    }

    function mergeImportedRecords(existing, imported) {
      const current = Array.isArray(existing) ? existing : []
      const incoming = Array.isArray(imported) ? imported : []
      const existingIds = new Set(current.map(record => record.id))
      const added = []
      const incomingIds = new Set()
      for (const record of incoming) {
        if (incomingIds.has(record.id)) continue
        incomingIds.add(record.id)
        if (!existingIds.has(record.id)) added.push(record)
      }
      const skipped = incomingIds.size - added.length
      if (current.length + added.length > MAX_SAVED_RECORDS) {
        return { ok: false, reason: 'limit', added: 0, skipped, records: current }
      }
      return { ok: true, added: added.length, skipped, records: [...added, ...current] }
    }

    function readCallRecords(storage) {
      try {
        const raw = storage?.getItem?.(CALL_RECORDS_KEY)
        if (typeof raw !== 'string' || raw.length === 0) return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        const records = []
        const seen = new Set()
        for (const item of parsed) {
          const record = normalizeStoredRecord(item)
          if (record === null || seen.has(record.id)) continue
          seen.add(record.id)
          records.push(record)
          if (records.length >= MAX_SAVED_RECORDS) break
        }
        return records
      } catch {
        return []
      }
    }

    function writeCallRecords(storage, records) {
      if (!Array.isArray(records) || records.length > MAX_SAVED_RECORDS) return false
      try {
        storage?.setItem?.(CALL_RECORDS_KEY, JSON.stringify(records))
        return true
      } catch {
        return false
      }
    }

    function formatRecordTranscript(record) {
      const lines = [`角色：${record.personaName}`]
      if (record.summary) lines.push(`摘要：${record.summary}`)
      lines.push('')
      for (const message of record.messages) {
        lines.push(`${message.role === 'user' ? '你' : record.personaName}：${message.text}`)
        if (Array.isArray(message.citations)) {
          for (const source of message.citations) lines.push(` 来源：${source.title} ${source.url}`)
        }
      }
      return lines.join('\n')
    }

    function formatRecordTime(value) {
      const time = Date.parse(value)
      if (!Number.isFinite(time)) return ''
      try { return new Date(time).toLocaleString() } catch { return new Date(time).toISOString() }
    }
