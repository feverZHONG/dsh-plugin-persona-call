    function apply(ctx) {
      const call = createCallController()
      const api = createCallApi((...args) => fetch(...args))
      ctx.effect(() => () => { call.dispose() }, 'persona-call: dispose browser call state')
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'persona-call: dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.effect(() => () => {
        try {
          if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) ctx.layout.selectPanel(null)
        } catch {
          // The layout owner may already be disposing.
        }
      }, 'persona-call: leave panel on dispose')

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 31,
        locale: NS,
        label: () => t('panel.title'),
      }, PersonaCallPanelIcon))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({ call, api }),
      }, PersonaCallPage))
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply,
      __test: {
        locales: { zh, en },
        ERROR_KEYS,
        ACTIVITY_KEYS,
        normalizeProfile,
        DEFAULT_PROFILE,
        splitSpeechSentences,
        joinSpeechSentences,
        normalizeHistory,
        normalizePersonaAvatar,
        normalizeKeypadInput,
        callViewFor,
        trimHistory,
        normalizeSources,
        collectSources,
        historyToMessages,
        assistantVisibleText,
        utf8ByteLength,
        LOOKUP_TOOLS,
        MAX_REPLAY_BYTES_PER_TURN,
        buildSystemPrompt,
        encodePcm16Wav,
        rmsLevel,
        pcm16ToFloat32,
        createPcmPlayer,
        callError,
        readCallJson,
        errorFromResponse,
        consumeNdjson,
        createCallApi,
        createCallController,
        formatCallText,
        describeCallError,
        describeCallActivity,
        readPersonaCallProfile,
        writePersonaCallProfile,
        PERSONA_CALL_GREETING_KEY,
        normalizeGreetingSettings,
        readGreetingSettings,
        writeGreetingSettings,
        greetingKeyFor,
        readSelectedWorkbenchPersonaId,
        writeSelectedWorkbenchPersonaId,
        PERSONA_CALL_SELECTED_PERSONA_KEY,
        supportedPersonaVoice,
        PERSONA_CALL_EXTENSIONS_KEY,
        KEYPAD_ROWS,
        KEYPAD_LETTERS,
        layoutFor,
        readExtensionBook,
        writeExtensionBook,
        allocateExtensions,
        resolveExtensionCode,
        extensionCodeFor,
        buildContactDirectory,
        T9_DIGIT_BY_LETTER,
        latinT9Variant,
        buildT9Index,
        t9Suggestions,
        appendKeypadInput,
        backspaceKeypadInput,
        appendDialQuery,
        PHONE_KEY_CONFIRM_TEXT,
        PHONE_KEY_CANCEL_TEXT,
        OPENING_USER_TEXT,
        MAX_GREETING_CHARS,
        CALL_RECORDS_KEY,
        createCallRecord,
        readCallRecords,
        writeCallRecords,
        formatRecordTranscript,
        normalizeRecordMessages,
        normalizeSummaryText,
        normalizeRecordTitle,
        effectiveRecordTitle,
        recordSearchText,
        filterCallRecords,
        renameCallRecord,
        saveRecordSummary,
        createRecordBackup,
        serializeRecordBackup,
        parseRecordBackup,
        mergeImportedRecords,
        CALL_RECORD_BACKUP_FORMAT,
        CALL_RECORD_BACKUP_VERSION,
        SUMMARY_PROFILE,
        MAX_SAVED_RECORDS,
        MAX_RECORD_TITLE_CHARS,
        MAX_RECORD_BACKUP_BYTES,
        PersonaCallPage,
        PersonaCallPanelIcon,
      },
    }
  },
})
