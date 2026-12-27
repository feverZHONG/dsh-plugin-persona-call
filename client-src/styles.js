    const CALL_CSS = `
.pc-page { display:flex; flex-direction:column; width:100%; height:100%; min-width:0; min-height:0; overflow:auto; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font-size:14px; line-height:1.6; }
.pc-content { width:100%; max-width:1040px; margin:0 auto; padding:28px clamp(16px, 4vw, 40px) 48px; box-sizing:border-box; }
.pc-header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:20px; }
.pc-header h1 { margin:0; font-size:22px; line-height:30px; font-weight:600; }
.pc-subtitle { margin:8px 0 0; max-width:760px; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.7; }
.pc-badge { flex:none; padding:4px 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; color:var(--dsw-alias-label-secondary); font-size:12px; white-space:nowrap; }
.pc-badge-on { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, var(--dsw-alias-border-l1)); color:var(--dsw-alias-brand-primary); }
.pc-card { border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-1); padding:18px; box-sizing:border-box; min-width:0; }
.pc-card h2 { margin:0 0 12px; font-size:15px; line-height:22px; font-weight:600; }
.pc-layout { display:grid; grid-template-columns:minmax(0, 1.15fr) minmax(0, .85fr); gap:18px; align-items:start; }
@media (max-width: 820px) { .pc-layout { grid-template-columns:1fr; } .pc-content { padding:20px 16px 36px; } }
.pc-field { display:flex; flex-direction:column; gap:5px; margin-bottom:14px; }
.pc-field label { font-size:12px; font-weight:600; color:var(--dsw-alias-label-primary); }
.pc-input { width:100%; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:9px 10px; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font:inherit; font-size:13px; line-height:1.6; }
.pc-input:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.pc-input:disabled { opacity:.65; }
textarea.pc-input { min-height:150px; resize:vertical; }
.pc-hint { margin:6px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.65; }
.pc-inline { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.pc-actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:14px; }
.pc-button { appearance:none; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:7px 15px; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-layer-2); font:inherit; font-size:13px; line-height:20px; cursor:pointer; white-space:nowrap; }
.pc-button:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); }
.pc-button:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-button:disabled { opacity:.45; cursor:not-allowed; }
.pc-button-primary { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-label-primary); font-weight:600; }
.pc-button-danger { color:var(--dsw-alias-state-error-primary, var(--dsw-alias-label-primary)); }
.pc-button-wide { width:100%; justify-content:center; padding:10px 18px; font-size:14px; }
.pc-button-hold { user-select:none; -webkit-user-select:none; touch-action:none; }
.pc-button-hold.pc-button-holding { box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent); }
.pc-notice { border:1px solid var(--dsw-alias-border-l1); border-radius:10px; padding:11px 13px; background:var(--dsw-alias-bg-base); margin-top:10px; }
.pc-notice p { margin:0; font-size:12px; line-height:1.7; color:var(--dsw-alias-label-secondary); }
.pc-notice p + p { margin-top:4px; }
.pc-notice-warn { border-color:var(--dsw-alias-state-warn-primary); color:var(--dsw-alias-state-warn-primary); }
.pc-notice-ok { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l1)); }
.pc-lookup { display:flex; align-items:flex-start; gap:9px; margin-top:10px; padding:11px 13px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-base); cursor:pointer; }
.pc-lookup input { flex:none; width:16px; height:16px; margin:3px 0 0; accent-color:var(--dsw-alias-brand-primary); }
.pc-lookupBody { min-width:0; }
.pc-lookupTitle { display:block; font-size:13px; line-height:1.6; font-weight:600; color:var(--dsw-alias-label-primary); }
.pc-lookup .pc-hint { margin:2px 0 0; }
.pc-credential { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 12px; }
.pc-credentialText { display:flex; align-items:flex-start; gap:7px; min-width:0; font-size:12px; line-height:1.65; }
.pc-statusDot { flex:none; width:8px; height:8px; margin-top:5px; border-radius:50%; background:var(--dsw-alias-label-secondary); }
.pc-statusDot-ok { background:var(--dsw-alias-brand-primary); }
.pc-statusDot-bad { background:var(--dsw-alias-state-warn-primary); }
.pc-error { border:1px solid var(--dsw-alias-state-warn-primary); border-radius:10px; padding:12px 14px; background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, var(--dsw-alias-bg-layer-1)); margin-top:12px; }
.pc-error strong { display:block; margin-bottom:2px; font-size:13px; color:var(--dsw-alias-state-warn-primary); }
.pc-error p { margin:0; font-size:13px; line-height:1.6; }
.pc-call { display:flex; flex-direction:column; gap:16px; }
.pc-callTop { display:flex; flex-wrap:wrap; align-items:center; gap:14px; padding:18px; border:1px solid var(--dsw-alias-border-l1); border-radius:18px; background:linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, var(--dsw-alias-bg-layer-1)), var(--dsw-alias-bg-layer-1)); }
.pc-avatar { flex:none; display:flex; align-items:center; justify-content:center; width:58px; height:58px; border-radius:50%; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); color:var(--dsw-alias-brand-primary); font-size:24px; font-weight:600; }
.pc-callIdentity { flex:1; min-width:150px; }
.pc-callIdentity h2 { margin:0; font-size:20px; line-height:28px; font-weight:600; overflow-wrap:anywhere; }
.pc-statusRow { display:flex; align-items:center; flex-wrap:wrap; gap:6px 8px; margin-top:4px; color:var(--dsw-alias-label-secondary); font-size:13px; }
.pc-activity { margin-top:5px; color:var(--dsw-alias-brand-primary); font-size:12px; line-height:1.6; }
.pc-pulse { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--dsw-alias-brand-primary); }
.pc-pulse-active { animation:pc-pulse 1.4s ease-in-out infinite; }
@keyframes pc-pulse { 0%, 100% { opacity:1; transform:scale(1); } 50% { opacity:.35; transform:scale(.75); } }
@media (prefers-reduced-motion: reduce) { .pc-pulse-active { animation:none; } }
.pc-callMeta { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; }
.pc-messages { display:flex; flex-direction:column; gap:12px; min-height:220px; max-height:min(48dvh, 520px); overflow:auto; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-1); scrollbar-gutter:stable; }
.pc-empty { flex:1; display:flex; align-items:center; justify-content:center; text-align:center; min-height:180px; padding:16px; color:var(--dsw-alias-label-secondary); font-size:13px; }
.pc-message { display:flex; flex-direction:column; gap:3px; max-width:90%; }
.pc-message-user { align-self:flex-end; align-items:flex-end; }
.pc-message-assistant { align-self:flex-start; align-items:flex-start; }
.pc-messageAuthor { padding:0 3px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:16px; max-width:100%; overflow-wrap:anywhere; }
.pc-bubble { padding:9px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font-size:14px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; max-width:100%; box-sizing:border-box; }
.pc-message-user .pc-bubble { border-bottom-right-radius:4px; border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1)); }
.pc-message-assistant .pc-bubble { border-bottom-left-radius:4px; }
.pc-bubble-streaming { box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary); }
.pc-bubble-interrupted { border-style:dashed; opacity:.88; }
.pc-messageNote { padding:0 3px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:16px; }
.pc-sources { display:flex; flex-direction:column; align-items:flex-start; gap:4px; max-width:100%; padding:1px 3px 0; }
.pc-sourcesToggle { appearance:none; border:0; border-radius:6px; padding:1px 5px 1px 0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; line-height:18px; font-weight:600; cursor:pointer; }
.pc-sourcesToggle:hover { color:var(--dsw-alias-brand-primary); text-decoration:underline; text-underline-offset:2px; }
.pc-sourcesToggle:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-sourcesList { display:flex; flex-direction:column; gap:3px; max-width:100%; padding:1px 0 2px 2px; }
.pc-sourceLink { display:block; max-width:100%; color:var(--dsw-alias-brand-primary); font-size:12px; line-height:1.6; text-decoration:underline; text-underline-offset:2px; overflow-wrap:anywhere; }
.pc-sourceLink:hover { text-decoration-thickness:2px; }
.pc-sourceLink:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; border-radius:3px; }
.pc-typing { color:var(--dsw-alias-label-secondary); font-size:12px; }
.pc-controls { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:14px; border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-1); }
.pc-controls .pc-spacer { flex:1 1 12px; }
.pc-footerNote { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; margin:2px 0 0; }
.pc-buttonSmall { padding:4px 11px; font-size:12px; line-height:18px; }
.pc-recordsSection { margin-top:18px; }
.pc-recordsSection h2 { margin:0 0 4px; font-size:15px; line-height:22px; font-weight:600; }
.pc-recordList { display:flex; flex-direction:column; gap:10px; margin-top:12px; }
.pc-record { border:1px solid var(--dsw-alias-border-l1); border-radius:12px; padding:12px 14px; background:var(--dsw-alias-bg-base); min-width:0; }
.pc-recordDraft { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 46%, var(--dsw-alias-border-l1)); background:var(--dsw-alias-bg-layer-1); }
.pc-recordHead { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:8px; min-width:0; }
.pc-recordTitle { font-size:14px; line-height:1.6; font-weight:600; overflow-wrap:anywhere; }
.pc-recordMeta { margin-top:2px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.65; overflow-wrap:anywhere; }
.pc-recordSummary { margin:9px 0 0; padding:8px 10px; border-left:2px solid var(--dsw-alias-brand-primary); border-radius:0 8px 8px 0; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); font-size:13px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; }
.pc-recordMessages { display:flex; flex-direction:column; gap:10px; margin-top:12px; padding:12px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); max-height:360px; overflow:auto; }
.pc-recordActions { display:flex; flex-wrap:wrap; align-items:center; gap:7px; margin-top:10px; }
.pc-recordNotice { color:var(--dsw-alias-brand-primary); font-size:12px; line-height:1.6; }
.pc-recordError { color:var(--dsw-alias-state-warn-primary); font-size:12px; line-height:1.6; margin-top:8px; }
.pc-recordsEmpty { margin:8px 0 0; }
.pc-srOnly { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0, 0, 0, 0); white-space:nowrap; border:0; }
.pc-saved { color:var(--dsw-alias-brand-primary); font-size:12px; }
@media (max-width: 520px) { .pc-card { padding:14px; } .pc-callTop { padding:14px; } .pc-avatar { width:48px; height:48px; font-size:20px; } .pc-button { padding:7px 12px; } .pc-message { max-width:94%; } }

/* v0.5.0 — call-first layout */
.pc-pageIdle { background:radial-gradient(1000px 460px at 50% -120px, color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent), transparent 72%), var(--dsw-alias-bg-base); }
.pc-content { max-width:900px; }
.pc-headerCompact { align-items:center; margin-bottom:8px; }
.pc-headerCompact h1 { font-size:18px; line-height:26px; }
.pc-headerCompact .pc-subtitle { margin-top:2px; max-width:560px; font-size:12px; }
.pc-tabs { display:flex; width:fit-content; max-width:100%; margin:0 auto 14px; padding:4px; gap:4px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-layer-1); }
.pc-tab { appearance:none; border:0; border-radius:999px; padding:7px 18px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:13px; line-height:20px; cursor:pointer; white-space:nowrap; }
.pc-tab:hover { color:var(--dsw-alias-label-primary); }
.pc-tab:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.pc-tabActive { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 20%, transparent); color:var(--dsw-alias-label-primary); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); font-weight:600; }
.pc-tabActive:hover { color:var(--dsw-alias-label-primary); }
.pc-dialTab { display:flex; flex-direction:column; }
.pc-dialHero { display:flex; flex-direction:column; align-items:center; text-align:center; padding:clamp(18px, 5vh, 42px) 12px 10px; }
.pc-avatarHero { width:92px; height:92px; font-size:36px; background:linear-gradient(145deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, var(--dsw-alias-bg-layer-1)), color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1))); box-shadow:0 0 0 8px color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
.pc-dialKicker { margin-top:16px; color:var(--dsw-alias-brand-primary); font-size:11px; line-height:16px; font-weight:600; letter-spacing:.06em; }
.pc-dialName { margin:2px 0 0; max-width:min(100%, 560px); font-size:30px; line-height:38px; font-weight:650; overflow-wrap:anywhere; }
.pc-chips { display:flex; flex-wrap:wrap; justify-content:center; gap:6px; margin-top:10px; }
.pc-chip { display:inline-flex; align-items:center; padding:3px 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; white-space:nowrap; }
.pc-chipOn { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l1)); color:var(--dsw-alias-brand-primary); }
.pc-startButton { margin-top:22px; min-width:224px; min-height:54px; padding:13px 30px; font-size:16px; line-height:24px; box-shadow:0 8px 22px color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.pc-credentialLine { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:4px 8px; margin-top:12px; max-width:620px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.65; }
.pc-textButton { appearance:none; border:0; border-radius:4px; padding:2px 0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; text-decoration:underline; text-decoration-color:transparent; text-underline-offset:3px; }
.pc-textButton:hover:not(:disabled) { color:var(--dsw-alias-brand-primary); text-decoration-color:currentColor; }
.pc-textButton:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-textButton:disabled { opacity:.5; cursor:not-allowed; }
.pc-disclosureButton { appearance:none; margin-top:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:7px 16px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; }
.pc-disclosureButton:hover { color:var(--dsw-alias-label-primary); border-color:var(--dsw-alias-brand-primary); }
.pc-disclosureButton:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-settingsPanel { margin-top:16px; }
.pc-settingsPanel .pc-card { background:var(--dsw-alias-bg-layer-1); }
.pc-reviewContent { max-width:760px; }
.pc-reviewHero { text-align:center; padding:16px 8px 14px; }
.pc-reviewHero .pc-dialKicker { margin-top:0; }
.pc-reviewTitle { margin:4px 0 0; font-size:26px; line-height:34px; font-weight:650; }
.pc-heroSub { margin:6px auto 0; max-width:560px; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.7; }
.pc-pageCall { overflow:hidden; background:radial-gradient(900px 500px at 50% -100px, color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent), transparent 70%), var(--dsw-alias-bg-base); }
.pc-pageCall .pc-callStage { display:flex; flex:1; flex-direction:column; gap:12px; width:100%; max-width:760px; min-height:0; margin:0 auto; padding:12px clamp(14px, 2.8vw, 26px) 18px; box-sizing:border-box; }
.pc-stageTop { display:flex; flex:none; align-items:center; justify-content:space-between; gap:8px; min-height:28px; }
.pc-stageBrand { color:var(--dsw-alias-label-secondary); font-size:13px; line-height:20px; font-weight:600; }
.pc-stageChips { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px; }
.pc-voiceHero { display:flex; flex:none; flex-direction:column; align-items:center; gap:8px; padding:2px 0; }
.pc-voiceOrb { position:relative; display:flex; align-items:center; justify-content:center; width:104px; height:104px; border-radius:50%; }
.pc-voiceOrb::before { content:""; position:absolute; inset:-7px; border-radius:50%; border:2px solid transparent; pointer-events:none; }
.pc-voiceOrb-listening::before { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, transparent); animation:pc-ring-listen 1.8s ease-in-out infinite; }
.pc-voiceOrb-thinking::before { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 36%, transparent); border-style:dashed; animation:pc-ring-spin 7s linear infinite; }
.pc-voiceOrb-speaking::before { border-color:var(--dsw-alias-brand-primary); animation:pc-ring-speak 1s ease-in-out infinite; }
.pc-voiceOrb-paused::before { border-color:var(--dsw-alias-border-l1); }
.pc-voiceOrb-connecting::before { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, transparent); border-style:dotted; animation:pc-ring-spin 4s linear infinite; }
.pc-avatarStage { width:88px; height:88px; font-size:34px; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-1)); box-shadow:0 0 0 6px color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
.pc-voiceOrb-speaking .pc-avatarStage { opacity:.16; }
.pc-wave { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:5px; pointer-events:none; }
.pc-waveBar { display:block; width:4px; height:22px; border-radius:99px; background:var(--dsw-alias-brand-primary); animation:pc-wave-bar .9s ease-in-out infinite; }
.pc-stateLabel { max-width:96%; color:var(--dsw-alias-label-primary); font-size:18px; line-height:1.5; font-weight:600; text-align:center; }
.pc-micPill { display:inline-flex; align-items:center; gap:6px; padding:2px 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:18px; }
.pc-micDot { display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--dsw-alias-label-secondary); }
.pc-micPillOn { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l1)); color:var(--dsw-alias-brand-primary); }
.pc-micPillOn .pc-micDot { background:var(--dsw-alias-brand-primary); animation:pc-mic-blink 1.6s ease-in-out infinite; }
.pc-stageMessages { flex:1; min-height:140px; max-height:none; border-radius:18px; padding:16px; background:var(--dsw-alias-bg-layer-1); }
.pc-controlsStage { flex:none; gap:9px; padding:11px 13px; border-radius:20px; background:var(--dsw-alias-bg-layer-1); box-shadow:0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent); }
.pc-primaryBig { min-height:52px; padding:10px 24px; border-radius:999px; font-size:15px; line-height:22px; font-weight:600; }
.pc-buttonSoft { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }
.pc-buttonDangerSolid { border-color:transparent; background:var(--dsw-alias-state-error-primary, #c95757); color:#fff; font-weight:600; }
.pc-buttonDangerSolid:hover:not(:disabled) { border-color:transparent; filter:brightness(1.06); }
.pc-hangupButton { min-height:44px; margin-left:auto; padding:9px 20px; border-radius:999px; }
.pc-stageMeta { display:flex; flex:none; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:2px 12px; padding:0 6px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.6; }
.pc-stageMetaActions { display:flex; flex-wrap:wrap; align-items:center; gap:0 12px; }
.pc-infoPanel { flex:none; max-height:26vh; overflow:auto; padding:10px 13px; border:1px solid var(--dsw-alias-border-l1); border-radius:14px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; }
.pc-infoPanel p { margin:0; }
.pc-infoPanel p + p { margin-top:3px; }
@keyframes pc-ring-listen { 0%, 100% { transform:scale(1); opacity:.55; } 50% { transform:scale(1.1); opacity:1; } }
@keyframes pc-ring-speak { 0%, 100% { transform:scale(1); opacity:.6; } 50% { transform:scale(1.07); opacity:1; } }
@keyframes pc-ring-spin { to { transform:rotate(360deg); } }
@keyframes pc-wave-bar { 0%, 100% { height:8px; opacity:.55; } 50% { height:26px; opacity:1; } }
@keyframes pc-mic-blink { 0%, 100% { opacity:1; } 50% { opacity:.35; } }
@media (prefers-reduced-motion: reduce) { .pc-voiceOrb::before, .pc-waveBar, .pc-micPillOn .pc-micDot { animation:none !important; } }
@media (max-width:520px) {
  .pc-avatarHero { width:78px; height:78px; font-size:30px; }
  .pc-avatarStage { width:72px; height:72px; font-size:28px; }
  .pc-voiceOrb { width:88px; height:88px; }
  .pc-dialName { font-size:26px; line-height:34px; }
  .pc-stateLabel { font-size:16px; }
  .pc-pageCall .pc-callStage { gap:9px; padding:10px 12px 14px; }
  .pc-controlsStage { padding:10px; gap:7px; }
  .pc-primaryBig { min-height:48px; padding:9px 18px; }
  .pc-hangupButton { min-height:42px; padding:8px 15px; }
  .pc-tab { padding:6px 14px; }
}

/* v0.12.0 — the stage is the call; controls are quiet until needed. */
.pc-presence { --pc-presence-size:208px; position:relative; display:flex; align-items:center; justify-content:center; width:var(--pc-presence-size); height:var(--pc-presence-size); flex:none; border-radius:50%; isolation:isolate; }
.pc-presence::before { content:""; position:absolute; z-index:-1; inset:-14%; border-radius:50%; background:radial-gradient(circle at 50% 52%, color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent), transparent 68%); filter:blur(10px); opacity:.85; }
.pc-presenceHalo { position:absolute; inset:4%; overflow:hidden; border-radius:50%; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, var(--dsw-alias-border-l1)); background:radial-gradient(circle at 34% 28%, color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, var(--dsw-alias-bg-layer-1)), color-mix(in srgb, var(--dsw-alias-brand-primary) 19%, var(--dsw-alias-bg-layer-1)) 56%, color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))); box-shadow:inset 0 0 34px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent), 0 16px 42px color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent); }
.pc-presenceHalo::after { content:""; position:absolute; inset:0; border-radius:50%; pointer-events:none; }
.pc-presenceAvatar { position:absolute; z-index:1; inset:8%; width:84%; height:84%; border-radius:50%; object-fit:cover; border:1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); box-shadow:0 8px 26px color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent); user-select:none; }
.pc-presenceInitial { position:relative; z-index:1; color:var(--dsw-alias-label-primary); font-size:calc(var(--pc-presence-size) * .32); line-height:1; font-weight:650; letter-spacing:-.03em; user-select:none; }
.pc-presenceDial { --pc-presence-size:126px; }
.pc-presence-connecting .pc-presenceHalo { animation:pc-presence-connect 2.8s linear infinite; }
.pc-presence-connecting .pc-presenceHalo::after { border:2px dotted color-mix(in srgb, var(--dsw-alias-brand-primary) 62%, transparent); inset:6%; }
.pc-presence-listening .pc-presenceHalo { animation:pc-presence-breathe 2.8s ease-in-out infinite; }
.pc-presence-listening .pc-presenceHalo::after { inset:2%; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent); animation:pc-presence-listen 2.8s ease-in-out infinite; }
.pc-presence-thinking .pc-presenceHalo { background:conic-gradient(from 180deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1)), color-mix(in srgb, var(--dsw-alias-brand-primary) 36%, var(--dsw-alias-bg-layer-1)), color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))); animation:pc-presence-think 7s linear infinite; }
.pc-presence-speaking .pc-presenceHalo { animation:pc-presence-speak 1.35s ease-in-out infinite; box-shadow:inset 0 0 30px color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent), 0 12px 38px color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.pc-presence-speaking .pc-presenceHalo::after { inset:-5%; border:2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, transparent); animation:pc-presence-echo 1.8s ease-out infinite; }
.pc-presence-paused .pc-presenceHalo { filter:saturate(.45); opacity:.72; }
.pc-presence-paused::before { opacity:.3; }
.pc-pageCall { overflow:auto; background:radial-gradient(820px 520px at 50% 24%, color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent), transparent 70%), var(--dsw-alias-bg-base); }
.pc-pageCall .pc-callStage { display:flex; flex:1 1 auto; flex-direction:column; gap:10px; width:100%; max-width:760px; min-height:0; margin:0 auto; padding:18px clamp(16px, 3vw, 28px) 12px; box-sizing:border-box; }
.pc-stageTop { display:flex; flex:none; align-items:center; justify-content:space-between; gap:12px; min-height:34px; }
.pc-stageWho { display:flex; flex-wrap:wrap; align-items:center; gap:5px 9px; min-width:0; }
.pc-stageName { max-width:min(62vw, 440px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--dsw-alias-label-primary); font-size:15px; line-height:24px; font-weight:600; }
.pc-stageTag { display:inline-flex; align-items:center; padding:1px 8px; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, var(--dsw-alias-border-l1)); border-radius:999px; color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); font-size:11px; line-height:18px; white-space:nowrap; }
.pc-captionToggle { appearance:none; display:inline-flex; flex:none; align-items:center; gap:6px; min-height:32px; padding:4px 10px; border:1px solid transparent; border-radius:999px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; }
.pc-captionToggle:hover, .pc-captionToggleOn { border-color:var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.pc-captionToggle:focus-visible, .pc-dockButton:focus-visible, .pc-trayButton:focus-visible, .pc-optionButton:focus-visible, .pc-captionSources:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-stageHero { position:relative; display:flex; flex:1 1 auto; flex-direction:column; align-items:center; justify-content:center; gap:7px; min-height:214px; padding:4px 0 2px; text-align:center; }
.pc-presenceStage { --pc-presence-size:clamp(126px, min(28vw, 25vh), 204px); margin-bottom:4px; }
.pc-stageState { max-width:92%; color:var(--dsw-alias-label-primary); font-size:clamp(20px, 2.4vw, 25px); line-height:1.35; font-weight:600; letter-spacing:-.01em; }
.pc-stageHero-paused .pc-stageState { color:var(--dsw-alias-label-secondary); }
.pc-stageHint { max-width:94%; min-height:20px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:20px; }
.pc-pageCall .pc-activity { margin-top:0; color:var(--dsw-alias-brand-primary); font-size:12px; line-height:20px; }
.pc-pageCall .pc-error { flex:none; width:100%; max-width:560px; margin:0 auto; padding:8px 12px; border-radius:12px; box-sizing:border-box; }
.pc-pageCall .pc-error strong { margin-bottom:1px; font-size:12px; }
.pc-pageCall .pc-error p { font-size:12px; line-height:1.55; }
.pc-transcriptSlot { display:flex; flex:none; align-items:center; justify-content:center; width:100%; min-height:70px; max-height:92px; }
.pc-caption { display:grid; grid-template-columns:auto minmax(0, 1fr) auto; align-items:start; gap:3px 9px; width:100%; max-width:620px; margin:0 auto; padding:4px 4px; box-sizing:border-box; text-align:left; }
.pc-captionAuthor { padding-top:2px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:20px; font-weight:600; white-space:nowrap; }
.pc-captionText { display:-webkit-box; overflow:hidden; -webkit-box-orient:vertical; -webkit-line-clamp:3; color:var(--dsw-alias-label-primary); font-size:14px; line-height:22px; overflow-wrap:anywhere; }
.pc-captionStreaming { color:var(--dsw-alias-label-primary); }
.pc-captionInterrupted { color:var(--dsw-alias-label-secondary); font-style:italic; }
.pc-captionEmpty { grid-column:1 / -1; padding:15px 4px; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:22px; text-align:center; }
.pc-captionSources { appearance:none; align-self:center; border:0; border-radius:6px; padding:1px 2px; background:transparent; color:var(--dsw-alias-brand-primary); font:inherit; font-size:11px; line-height:20px; font-weight:600; white-space:nowrap; cursor:pointer; }
.pc-captionSources:hover { text-decoration:underline; text-underline-offset:2px; }
.pc-callStageOpen .pc-stageHero { flex:0 0 auto; min-height:0; gap:4px; padding:0; }
.pc-callStageOpen .pc-presenceStage { --pc-presence-size:98px; margin-bottom:2px; }
.pc-callStageOpen .pc-stageHint { display:none; }
.pc-callStageOpen .pc-stageState { font-size:17px; }
.pc-transcriptSlotOpen { flex:1 1 auto; align-items:stretch; min-height:118px; max-height:42vh; }
.pc-transcriptSlotOpen > div { width:100%; height:100%; }
.pc-stageMessages { flex:1 1 auto; width:100%; min-height:0; max-height:none; height:100%; padding:12px 14px; border-radius:18px; box-sizing:border-box; background:var(--dsw-alias-bg-layer-1); }
.pc-stageMessages .pc-empty { min-height:96px; padding:10px; }
.pc-callOptions { flex:none; width:min(100%, 440px); margin:0 auto; padding:10px 12px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:16px; background:var(--dsw-alias-bg-layer-1); box-shadow:0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }
.pc-callOptionsRow { display:flex; flex-wrap:wrap; justify-content:center; gap:6px; }
.pc-optionButton { appearance:none; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:5px 12px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; }
.pc-optionButton:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); }
.pc-optionButton:disabled { opacity:.45; cursor:not-allowed; }
.pc-callInfo { margin-top:8px; padding:8px 2px 0; border:0; border-top:1px solid var(--dsw-alias-border-l1); border-radius:0; background:transparent; max-height:24vh; }
.pc-stageActions { display:flex; flex:none; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; min-height:34px; }
.pc-trayButton { appearance:none; display:inline-flex; align-items:center; justify-content:center; min-height:34px; padding:5px 13px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-bg-layer-1) 80%, transparent); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:20px; white-space:nowrap; cursor:pointer; }
.pc-trayButton:hover { border-color:var(--dsw-alias-brand-primary); }
.pc-trayPrimary { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-brand-primary); font-weight:600; }
.pc-button-hold { user-select:none; -webkit-user-select:none; touch-action:none; }
.pc-button-hold.pc-button-holding { border-color:var(--dsw-alias-brand-primary); box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-label-primary); }
.pc-dock { display:grid; flex:none; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:4px; width:min(100%, 440px); margin:0 auto; }
.pc-dockButton { appearance:none; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:6px; width:100%; min-width:0; padding:0; border:0; border-radius:18px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:18px; cursor:pointer; text-align:center; }
.pc-dockButton svg { display:block; box-sizing:content-box; width:24px; height:24px; padding:15px; border:1px solid var(--dsw-alias-border-l1); border-radius:50%; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); box-shadow:0 6px 18px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); transition:transform .16s ease, border-color .16s ease, background .16s ease; }
.pc-dockButton:hover:not(:disabled) svg { transform:translateY(-2px); border-color:var(--dsw-alias-brand-primary); }
.pc-dockButton:disabled { opacity:.5; cursor:not-allowed; }
.pc-dockLabel { display:block; max-width:100%; min-height:18px; overflow-wrap:anywhere; }
.pc-dockMain { color:var(--dsw-alias-label-primary); font-weight:600; }
.pc-dockMain svg { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-label-primary); box-shadow:0 8px 24px color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent); }
.pc-dockMain:hover:not(:disabled) svg { border-color:var(--dsw-alias-brand-primary); }
.pc-dockHangup { color:var(--dsw-alias-state-error-primary, #c95757); }
.pc-dockHangup svg { border-color:transparent; background:var(--dsw-alias-state-error-primary, #c95757); color:#fff; box-shadow:0 8px 22px color-mix(in srgb, var(--dsw-alias-state-error-primary, #c95757) 24%, transparent); }
.pc-dockHangup:hover:not(:disabled) svg { border-color:transparent; background:var(--dsw-alias-state-error-primary, #c95757); filter:brightness(1.06); }
.pc-dockButtonOn svg { border-color:var(--dsw-alias-brand-primary); box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
.pc-stageFoot { flex:none; padding-top:1px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:16px; text-align:center; opacity:.82; }
.pc-dialHero .pc-presence { margin-bottom:4px; }
@keyframes pc-presence-breathe { 0%, 100% { transform:scale(.975); opacity:.86; } 50% { transform:scale(1.025); opacity:1; } }
@keyframes pc-presence-listen { 0%, 100% { transform:scale(.98); opacity:.35; } 50% { transform:scale(1.045); opacity:.9; } }
@keyframes pc-presence-think { to { transform:rotate(360deg); } }
@keyframes pc-presence-speak { 0%, 100% { transform:scale(.98); } 50% { transform:scale(1.035); } }
@keyframes pc-presence-echo { 0% { transform:scale(.95); opacity:.75; } 100% { transform:scale(1.14); opacity:0; } }
@keyframes pc-presence-connect { to { transform:rotate(360deg); } }
@media (max-width:520px) {
  .pc-pageCall .pc-callStage { gap:8px; padding:12px 12px 10px; }
  .pc-stageHero { min-height:186px; gap:4px; }
  .pc-presenceStage { --pc-presence-size:clamp(112px, 34vw, 160px); }
  .pc-stageName { max-width:56vw; font-size:14px; }
  .pc-caption { gap:2px 7px; }
  .pc-captionText { font-size:13px; line-height:21px; }
  .pc-captionToggle { padding:4px 6px; }
  .pc-dockButton svg { padding:13px; }
  .pc-dockLabel { font-size:11px; line-height:17px; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-presenceHalo, .pc-presenceHalo::after, .pc-dockButton svg { animation:none !important; transition:none !important; }
  .pc-dockButton:hover:not(:disabled) svg { transform:none; }
  .pc-presence::before { filter:none; }
}

/* v0.13.0 — one native telephone grid for local extension dialing and in-call digits. */
.pc-dialArea { display:grid; grid-template-columns:minmax(0, 1.12fr) minmax(250px, .88fr); align-items:start; gap:14px 22px; max-width:820px; margin:0 auto; }
.pc-dialArea .pc-dialHero { padding-top:14px; }
.pc-keypadPanel { width:100%; max-width:330px; margin:0 auto; padding:14px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:22px; background:var(--dsw-alias-bg-layer-1); box-shadow:0 10px 30px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.pc-keypadHead { text-align:center; }
.pc-keypadHead h3 { margin:0; color:var(--dsw-alias-label-primary); font-size:14px; line-height:20px; font-weight:650; }
.pc-keypadHint { margin:3px 0 0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.55; }
.pc-dialDisplay { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; min-height:66px; padding:7px 4px 5px; }
.pc-dialDigits { max-width:100%; min-height:38px; color:var(--dsw-alias-label-primary); font-size:30px; line-height:38px; font-weight:650; letter-spacing:.12em; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; text-align:center; }
.pc-dialResolved { min-height:18px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:18px; text-align:center; }
.pc-dialResolvedBad { color:var(--dsw-alias-state-warn-primary); }
.pc-keypadGrid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); margin:0 auto; }
.pc-keypadGrid-dial { grid-template-columns:repeat(3, 62px); justify-content:center; gap:8px 12px; }
.pc-keypadGrid-call { grid-template-columns:repeat(3, 50px); justify-content:center; gap:6px 9px; }
.pc-keyButton { appearance:none; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%; min-width:0; min-height:48px; aspect-ratio:1; padding:2px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:50%; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; cursor:pointer; transition:transform .12s ease, border-color .12s ease, background .12s ease; }
.pc-keyButton:hover { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pc-keyButton:active { transform:scale(.95); }
.pc-keyMain { display:block; font-size:21px; line-height:24px; font-weight:600; font-variant-numeric:tabular-nums; }
.pc-keySub { display:block; margin-top:1px; color:var(--dsw-alias-label-secondary); font-size:9px; line-height:11px; }
.pc-keypadGrid-call .pc-keyMain { font-size:20px; line-height:23px; }
.pc-keypadGrid-call .pc-keyButton { min-height:46px; }
.pc-keyButton:focus-visible, .pc-dialEntry:focus-visible, .pc-keypadTool:focus-visible, .pc-sendButton:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-dialDirectory { margin-top:9px; padding-top:8px; border-top:1px solid var(--dsw-alias-border-l1); }
.pc-dialDirectoryTitle { margin-bottom:5px; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:15px; font-weight:600; letter-spacing:.05em; text-align:center; }
.pc-dialDirectoryList { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 5px; max-height:82px; overflow:auto; padding:1px; scrollbar-gutter:stable; }
.pc-dialEntry { appearance:none; display:inline-flex; align-items:center; gap:5px; max-width:100%; padding:2px 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:11px; line-height:18px; cursor:pointer; text-align:left; }
.pc-dialEntry:hover { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.pc-dialEntryCode { flex:none; color:var(--dsw-alias-brand-primary); font-weight:700; font-variant-numeric:tabular-nums; }
.pc-dialEntryName { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pc-keypadPanelCall { max-width:310px; padding:10px 13px 9px; border-radius:18px; }
.pc-keypadPanelCall .pc-keypadHint { margin-top:1px; }
.pc-keypadScreen { display:flex; align-items:center; justify-content:space-between; gap:10px; width:min(100%, 208px); min-height:38px; margin:5px auto 4px; padding:3px 4px 5px; border-bottom:1px solid var(--dsw-alias-border-l1); box-sizing:border-box; }
.pc-keypadValue { min-width:0; color:var(--dsw-alias-label-primary); font-size:23px; line-height:30px; font-weight:650; letter-spacing:.13em; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
.pc-keypadValueEmpty { color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:500; letter-spacing:0; }
.pc-keypadCount { flex:none; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:16px; font-variant-numeric:tabular-nums; }
.pc-keypadTools { display:flex; align-items:center; justify-content:center; gap:7px; margin:2px auto 6px; }
.pc-keypadTool { appearance:none; display:inline-flex; align-items:center; gap:4px; min-height:28px; padding:2px 9px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; line-height:18px; cursor:pointer; }
.pc-keypadTool:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-label-primary); }
.pc-keypadTool:disabled { opacity:.4; cursor:not-allowed; }
.pc-keypadFooter { display:flex; align-items:center; gap:9px; width:min(100%, 230px); margin:7px auto 0; }
.pc-sendButton { appearance:none; display:inline-flex; flex:none; align-items:center; justify-content:center; gap:5px; min-height:36px; padding:6px 14px; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, var(--dsw-alias-border-l1)); border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; font-weight:600; cursor:pointer; }
.pc-sendButton:hover:not(:disabled) { filter:brightness(1.06); }
.pc-sendButton:disabled { opacity:.4; cursor:not-allowed; }
.pc-keypadStatus { flex:1; min-width:0; margin:0; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:15px; }
.pc-keypadStatusBad { color:var(--dsw-alias-state-warn-primary); }
.pc-keypadPrivacy { margin:4px 0 0; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:15px; text-align:center; }
.pc-stageTools { display:flex; flex:none; flex-wrap:wrap; justify-content:flex-end; gap:1px; margin-left:auto; }
.pc-stageTop { flex-wrap:wrap; row-gap:2px; }
.pc-stageWho { flex:1 1 120px; }
.pc-stageTools .pc-captionToggle { padding:4px 8px; white-space:nowrap; }
.pc-captionToggle:disabled { opacity:.45; cursor:not-allowed; }
.pc-callStageKeypad .pc-stageHero { flex:0 0 auto; min-height:0; gap:2px; padding:0; }
.pc-callStageKeypad .pc-presenceStage { --pc-presence-size:86px; margin-bottom:0; }
.pc-callStageKeypad .pc-stageHint { display:none; }
.pc-callStageKeypad .pc-stageState { font-size:16px; }
.pc-callStageKeypad { gap:7px; }
@media (max-width:720px) {
  .pc-dialArea { grid-template-columns:1fr; gap:6px; }
  .pc-dialArea .pc-dialHero { padding-top:10px; padding-bottom:4px; }
  .pc-keypadPanelDial { max-width:320px; }
}
@media (max-width:520px) {
  .pc-keypadPanel { padding:11px; border-radius:18px; }
  .pc-keypadPanelCall { padding:9px 10px 8px; }
  .pc-keypadGrid-dial { grid-template-columns:repeat(3, 58px); gap:7px 10px; }
  .pc-keypadGrid-call { grid-template-columns:repeat(3, 46px); gap:6px 8px; }
  .pc-keypadHead h3 { font-size:13px; }
  .pc-keypadHint { font-size:10px; }
  .pc-dialDigits { font-size:27px; line-height:34px; }
  .pc-stageTools .pc-captionToggle { padding:3px 5px; font-size:11px; }
  .pc-callStageKeypad .pc-presenceStage { --pc-presence-size:70px; }
  .pc-callStageKeypad .pc-stageState { font-size:15px; }
  .pc-keypadValue { font-size:20px; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-keyButton, .pc-keypadTool, .pc-sendButton { transition:none !important; }
  .pc-keyButton:active { transform:none; }
}

/* v0.14.0 — phone-style dialer, role contacts, and a right-side advanced settings rail. */
.pc-idleShell { position:relative; overflow:hidden; container-type:inline-size; }
.pc-idleScroll { width:100%; height:100%; overflow:auto; box-sizing:border-box; }
.pc-idleNav { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:8px 10px; margin:0 auto 12px; }
.pc-idleNav .pc-tabs { margin:0; }
.pc-settingsTrigger { appearance:none; display:inline-flex; align-items:center; gap:6px; min-height:36px; padding:5px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; }
.pc-settingsTrigger:hover, .pc-settingsTriggerOn { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-label-primary); }
.pc-dialer { display:flex; flex-direction:column; align-items:center; width:min(100%, 388px); margin:0 auto; padding:4px 4px 18px; box-sizing:border-box; }
.pc-dialContact { display:flex; align-items:center; justify-content:center; gap:12px; width:100%; padding:4px 6px 4px; box-sizing:border-box; text-align:left; }
.pc-dialContact .pc-presenceDial { --pc-presence-size:82px; margin:0; }
.pc-dialContactText { min-width:0; }
.pc-dialContact .pc-dialKicker { margin-top:0; font-size:10px; line-height:15px; }
.pc-dialContact .pc-dialName { margin:1px 0 0; font-size:23px; line-height:30px; text-align:left; }
.pc-dialContact .pc-chips { justify-content:flex-start; gap:4px; margin-top:5px; }
.pc-dialContact .pc-chip { font-size:10px; line-height:16px; padding:2px 7px; }
.pc-dialerScreen { position:relative; display:flex; justify-content:center; width:100%; min-height:82px; padding:8px 50px 3px; box-sizing:border-box; }
.pc-dialerReadout { min-width:0; text-align:center; }
.pc-dialerNumber { min-height:49px; color:var(--dsw-alias-label-primary); font-size:40px; line-height:49px; font-weight:450; letter-spacing:.055em; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
.pc-dialerNumberEmpty { color:var(--dsw-alias-label-secondary); font-size:14px; line-height:49px; font-weight:500; letter-spacing:0; }
.pc-dialerTarget { min-height:20px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:20px; }
.pc-dialerTargetBad { color:var(--dsw-alias-state-warn-primary); }
.pc-dialerBackspace { appearance:none; position:absolute; top:29px; right:0; display:flex; align-items:center; justify-content:center; width:38px; height:38px; padding:0; border:1px solid transparent; border-radius:50%; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.pc-dialerBackspace:hover:not(:disabled) { border-color:var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
.pc-dialerBackspace:disabled { opacity:.25; cursor:not-allowed; }
.pc-keypadGrid-dial { grid-template-columns:repeat(3, 74px); gap:4px 24px; justify-content:center; margin-top:3px; }
.pc-keypadGrid-dial .pc-keyButton { min-height:62px; padding:4px 2px; border-color:transparent; border-radius:20px; background:transparent; }
.pc-keypadGrid-dial .pc-keyButton:hover { border-color:transparent; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.pc-keypadGrid-dial .pc-keyMain { font-size:32px; line-height:35px; font-weight:450; letter-spacing:.01em; }
.pc-keypadGrid-dial .pc-keySub { margin-top:1px; font-size:10px; line-height:13px; letter-spacing:.07em; }
.pc-dialerHelp { margin:4px auto 3px; max-width:300px; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:16px; text-align:center; }
.pc-callButton { --pc-call-ink:#fff; appearance:none; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; margin-top:4px; padding:0; border:0; border-radius:22px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; cursor:pointer; }
.pc-callButtonCircle { display:flex; align-items:center; justify-content:center; width:74px; height:74px; border-radius:50%; background:#0c7c48; color:var(--pc-call-ink); box-shadow:0 9px 24px color-mix(in srgb, #0c7c48 30%, transparent); transition:transform .14s ease, background .14s ease; }
.pc-callButton:hover:not(:disabled) .pc-callButtonCircle { background:#096a3d; transform:translateY(-1px); }
.pc-callButton:active:not(:disabled) .pc-callButtonCircle { transform:translateY(0) scale(.97); }
.pc-callButton:disabled { cursor:not-allowed; }
.pc-callButton:disabled .pc-callButtonCircle { background:var(--dsw-alias-label-secondary); opacity:.36; box-shadow:none; }
.pc-callButtonLabel { max-width:300px; min-height:20px; font-size:13px; line-height:20px; font-weight:600; text-align:center; overflow-wrap:anywhere; }
.pc-callButton:disabled .pc-callButtonLabel { color:var(--dsw-alias-label-secondary); }
.pc-dialer .pc-credentialLine { margin-top:9px; }
.pc-dialer .pc-error { width:100%; box-sizing:border-box; }
.pc-settingsTrigger:focus-visible, .pc-settingsClose:focus-visible, .pc-dialerBackspace:focus-visible, .pc-callButton:focus-visible, .pc-contactFill:focus-visible, .pc-contactCall:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-contacts { width:100%; max-width:690px; margin:0 auto; padding-bottom:22px; }
.pc-contactsHead { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:8px 14px; padding:4px 4px 0; }
.pc-contactsHead h2 { margin:0; font-size:18px; line-height:26px; font-weight:650; }
.pc-contactsHead .pc-hint { margin-top:2px; }
.pc-contactList { display:flex; flex-direction:column; gap:7px; margin:12px 0 0; padding:0; list-style:none; }
.pc-contactRow { display:flex; align-items:stretch; gap:4px; min-width:0; border:1px solid var(--dsw-alias-border-l1); border-radius:17px; background:var(--dsw-alias-bg-layer-1); overflow:hidden; }
.pc-contactRowSelected { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 48%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.pc-contactFill { appearance:none; flex:1 1 auto; display:flex; align-items:center; gap:11px; min-width:0; padding:9px 11px; border:0; border-radius:14px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; text-align:left; cursor:pointer; }
.pc-contactFill:hover:not(:disabled) { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent); }
.pc-contactFill:disabled { cursor:default; }
.pc-contactAvatar { flex:none; display:flex; align-items:center; justify-content:center; width:38px; height:38px; border-radius:50%; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-base)); color:var(--dsw-alias-brand-primary); font-size:16px; line-height:1; font-weight:650; }
.pc-contactText { display:flex; flex:1; flex-direction:column; gap:1px; min-width:0; }
.pc-contactName { color:var(--dsw-alias-label-primary); font-size:14px; line-height:20px; font-weight:650; overflow-wrap:anywhere; }
.pc-contactMeta { color:var(--dsw-alias-label-secondary); font-size:11px; line-height:17px; overflow-wrap:anywhere; }
.pc-contactCall { --pc-call-ink:#fff; appearance:none; flex:none; align-self:center; display:inline-flex; align-items:center; justify-content:center; gap:5px; min-width:76px; min-height:38px; margin:6px 7px 6px 2px; padding:6px 12px; box-sizing:border-box; border:0; border-radius:999px; background:#0c7c48; color:var(--pc-call-ink); font:inherit; font-size:12px; line-height:20px; font-weight:600; cursor:pointer; }
.pc-contactCall:hover:not(:disabled) { background:#096a3d; }
.pc-contactCall:disabled { background:var(--dsw-alias-label-secondary); opacity:.4; cursor:not-allowed; }
.pc-settingsSidebar { position:absolute; z-index:30; top:0; right:0; bottom:0; display:flex; flex-direction:column; width:min(360px, 92%); padding:15px 14px 18px; box-sizing:border-box; border-left:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-base); box-shadow:-16px 0 46px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent); overflow-y:auto; overscroll-behavior:contain; }
.pc-settingsScrim { position:absolute; z-index:25; inset:0; background:color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent); }
.pc-settingsSidebarHead { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; margin-bottom:10px; }
.pc-settingsSidebarHead h2 { margin:0; font-size:18px; line-height:26px; font-weight:650; }
.pc-settingsSidebarHead .pc-hint { margin-top:2px; }
.pc-settingsClose { appearance:none; flex:none; display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; padding:0; border:1px solid var(--dsw-alias-border-l1); border-radius:50%; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); cursor:pointer; }
.pc-settingsClose:hover { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-label-primary); }
.pc-settingsSidebarBody { display:flex; flex-direction:column; gap:12px; min-width:0; }
.pc-settingsSidebar .pc-card { padding:14px; background:var(--dsw-alias-bg-layer-1); }
.pc-settingsSidebar .pc-layout { display:flex; flex-direction:column; gap:12px; }
@container (min-width: 860px) {
  .pc-settingsScrim { display:none; }
  .pc-settingsSidebar { width:360px; z-index:5; box-shadow:none; background:var(--dsw-alias-bg-layer-2); }
  .pc-idleShell.pc-settingsOpen .pc-idleScroll { padding-right:360px; }
}
@media (max-width:520px) {
  .pc-idleNav { gap:6px; margin-bottom:8px; }
  .pc-idleNav .pc-tab { padding:6px 12px; }
  .pc-settingsTrigger { padding:4px 9px; font-size:11px; }
  .pc-dialerNumber { font-size:34px; line-height:44px; }
  .pc-dialerScreen { min-height:75px; padding-left:42px; padding-right:42px; }
  .pc-keypadGrid-dial { grid-template-columns:repeat(3, 64px); gap:4px 18px; }
  .pc-keypadGrid-dial .pc-keyButton { min-height:56px; }
  .pc-keypadGrid-dial .pc-keyMain { font-size:29px; line-height:32px; }
  .pc-callButtonCircle { width:66px; height:66px; }
  .pc-contactCall { min-width:62px; padding:6px 9px; }
  .pc-contactAvatar { width:34px; height:34px; }
  .pc-settingsSidebar { padding:12px 10px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-callButtonCircle { transition:none !important; }
  .pc-callButton:hover:not(:disabled) .pc-callButtonCircle, .pc-callButton:active:not(:disabled) .pc-callButtonCircle { transform:none; }
}

/* v0.14.1 — fit the real DSH pane, not the browser viewport. */
.pc-idleShell .pc-content { padding-bottom:calc(68px + env(safe-area-inset-bottom, 0px)); }
.pc-idleShell .pc-idleScroll { scroll-padding-bottom:calc(72px + env(safe-area-inset-bottom, 0px)); }
.pc-idleShell[data-layout-height="compact"] .pc-content { padding-top:8px; padding-bottom:calc(72px + env(safe-area-inset-bottom, 0px)); }
.pc-idleShell[data-layout-height="compact"] .pc-headerCompact { margin-bottom:2px; }
.pc-idleShell[data-layout-height="compact"] .pc-headerCompact h1 { font-size:18px; line-height:25px; }
.pc-idleShell[data-layout-height="compact"] .pc-idleNav { gap:6px; margin-bottom:4px; }
.pc-idleShell[data-layout-height="compact"] .pc-settingsTrigger { min-height:32px; padding:4px 10px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialer { padding-top:0; padding-bottom:2px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact { gap:12px; padding:0 6px 2px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact .pc-presenceDial { --pc-presence-size:72px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact .pc-dialKicker { display:none; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact .pc-dialName { margin-top:0; font-size:25px; line-height:30px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact .pc-chips { gap:4px; margin-top:4px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialContact .pc-chip { padding:2px 8px; font-size:11px; line-height:17px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerScreen { min-height:68px; padding-top:3px; padding-bottom:2px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerNumber { min-height:44px; font-size:36px; line-height:44px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerNumberEmpty { font-size:27px; line-height:44px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerTarget { min-height:18px; line-height:18px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerBackspace { top:21px; width:36px; height:36px; }
.pc-idleShell[data-layout-height="compact"] .pc-keypadGrid-dial { grid-template-columns:repeat(3, 70px); gap:1px 20px; margin-top:0; }
.pc-idleShell[data-layout-height="compact"] .pc-keypadGrid-dial .pc-keyButton { min-height:52px; padding:2px; }
.pc-idleShell[data-layout-height="compact"] .pc-keypadGrid-dial .pc-keyMain { font-size:32px; line-height:34px; }
.pc-idleShell[data-layout-height="compact"] .pc-keypadGrid-dial .pc-keySub { margin-top:1px; font-size:10px; line-height:13px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerHelp { display:none; }
.pc-idleShell[data-layout-height="compact"] .pc-callButton { --pc-call-diameter:66px; gap:5px; margin-top:0; }
.pc-idleShell[data-layout-height="compact"] .pc-callButtonLabel { min-height:19px; font-size:13px; line-height:19px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialer .pc-credentialLine { margin-top:6px; font-size:11px; }
.pc-idleShell .pc-settingsSidebar { padding-bottom:calc(72px + env(safe-area-inset-bottom, 0px)); scroll-padding-bottom:calc(72px + env(safe-area-inset-bottom, 0px)); }
.pc-idleShell .pc-settingsSidebarHead { position:sticky; z-index:2; top:-15px; margin:-15px -14px 10px; padding:15px 14px 10px; border-bottom:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-base); }
.pc-callButtonDisc { position:relative; display:flex; flex:none; align-items:center; justify-content:center; width:var(--pc-call-diameter, 74px); height:var(--pc-call-diameter, 74px); }
.pc-callButtonDiscFill { position:absolute; inset:0; width:100%; height:100%; fill:var(--dsw-alias-state-success-primary, #0c7c48); filter:drop-shadow(0 9px 18px color-mix(in srgb, var(--dsw-alias-state-success-primary, #0c7c48) 30%, transparent)); transition:filter .14s ease; }
.pc-callButtonDiscIcon { position:relative; z-index:1; display:flex; align-items:center; justify-content:center; color:#fff; }
.pc-callButton:hover:not(:disabled) .pc-callButtonDiscFill { filter:brightness(1.1) drop-shadow(0 9px 18px color-mix(in srgb, var(--dsw-alias-state-success-primary, #0c7c48) 34%, transparent)); }
.pc-callButton:active:not(:disabled) .pc-callButtonDisc { transform:scale(.97); }
.pc-callButton:disabled .pc-callButtonDiscFill { fill:var(--dsw-alias-label-secondary); opacity:.36; filter:none; }
.pc-contactCall { background:var(--dsw-alias-state-success-primary, #0c7c48); }
.pc-contactCall:hover:not(:disabled) { background:var(--dsw-alias-state-success-primary, #0c7c48); filter:brightness(1.08); }
.pc-contactCall:disabled { background:var(--dsw-alias-label-secondary); }
.pc-idleShell .pc-settingsScrim { bottom:0; }
.pc-pageCall { overflow:hidden; }
.pc-pageCall .pc-callStage { overflow:hidden; padding-bottom:calc(58px + env(safe-area-inset-bottom, 0px)); }
.pc-pageCall .pc-callScroll { flex:1 1 auto; min-height:0; overflow:auto; display:flex; flex-direction:column; gap:10px; scrollbar-gutter:stable; overscroll-behavior:contain; scroll-padding-bottom:calc(64px + env(safe-area-inset-bottom, 0px)); }
.pc-callScrollBody { display:flex; flex:1 1 auto; flex-direction:column; gap:10px; min-height:0; }
.pc-callScroll .pc-transcriptSlotOpen { max-height:none; }
.pc-pageCall[data-layout-height="compact"] .pc-stageTop { min-height:30px; }
.pc-pageCall[data-layout-height="compact"] .pc-stageHero { min-height:118px; gap:3px; padding:0; }
.pc-pageCall .pc-presenceStage { --pc-presence-size:184px; }
.pc-pageCall[data-layout-width="narrow"] .pc-presenceStage { --pc-presence-size:132px; }
.pc-pageCall[data-layout-height="compact"] .pc-presenceStage { --pc-presence-size:112px; }
.pc-pageCall .pc-callStageOpen .pc-presenceStage { --pc-presence-size:92px; }
.pc-pageCall .pc-callStageKeypad .pc-presenceStage { --pc-presence-size:82px; }
.pc-pageCall .pc-callStageOpen .pc-stageHero,
.pc-pageCall .pc-callStageKeypad .pc-stageHero { min-height:0; }
.pc-pageCall[data-layout-height="compact"] .pc-stageState { font-size:18px; }
.pc-pageCall[data-layout-height="compact"] .pc-dockButton svg { padding:12px; }
.pc-pageCall[data-layout-height="compact"] .pc-keypadPanelCall { padding-top:8px; padding-bottom:7px; }
.pc-pageCall[data-layout-height="compact"] .pc-keypadGrid-call { grid-template-columns:repeat(3, 44px); gap:5px 8px; }
.pc-pageCall[data-layout-height="compact"] .pc-keypadGrid-call .pc-keyButton { min-height:42px; }
.pc-pageCall[data-layout-height="compact"] .pc-keypadPrivacy { margin-top:2px; }
.pc-idleShell[data-layout-width="narrow"] .pc-presenceDial { --pc-presence-size:64px; }
.pc-idleShell[data-layout-height="compact"] .pc-settingsSidebarHead { top:-15px; }
@media (max-width:520px) {
  .pc-idleShell .pc-settingsSidebarHead { top:-12px; margin:-12px -10px 10px; padding:12px 10px 9px; }
}
@container (max-width: 380px) {
  .pc-idleNav .pc-tab { padding:6px 9px; font-size:12px; }
  .pc-settingsTrigger { padding-left:8px; padding-right:8px; }
  .pc-dialContact .pc-presenceDial { --pc-presence-size:64px; }
  .pc-dialContact .pc-dialName { font-size:20px; line-height:26px; }
  .pc-dialerHelp { padding-left:6px; padding-right:6px; }
  .pc-keypadGrid-dial { grid-template-columns:repeat(3, 64px); column-gap:14px; }
  .pc-contactRow { gap:1px; }
  .pc-contactFill { gap:8px; padding-left:8px; padding-right:6px; }
  .pc-contactAvatar { width:32px; height:32px; font-size:14px; }
  .pc-contactCall { min-width:58px; margin-right:4px; padding:6px 8px; gap:3px; }
  .pc-settingsSidebar { width:100%; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-callButtonDisc, .pc-callButtonDiscFill { transition:none !important; }
  .pc-callButton:hover:not(:disabled) .pc-callButtonDiscFill { filter:drop-shadow(0 9px 18px color-mix(in srgb, var(--dsw-alias-state-success-primary, #0c7c48) 30%, transparent)); }
  .pc-callButton:active:not(:disabled) .pc-callButtonDisc { transform:none; }
}

/* v0.15.0 — T9 name matches while dialing; exact extensions still drive Call. */
.pc-dialerNumberLong { font-size:30px; letter-spacing:.02em; }
.pc-t9Results { display:flex; align-items:center; gap:6px; width:100%; max-width:360px; margin:1px auto 2px; padding:3px 2px 5px; overflow-x:auto; overscroll-behavior-x:contain; scrollbar-width:thin; scrollbar-gutter:stable; }
.pc-t9Result { appearance:none; display:inline-flex; flex:none; align-items:center; gap:6px; max-width:230px; min-height:36px; padding:4px 10px 4px 5px; box-sizing:border-box; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 27%, var(--dsw-alias-border-l1)); border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:18px; cursor:pointer; text-align:left; }
.pc-t9Result:hover { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1)); }
.pc-t9Result:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-t9Avatar { flex:none; display:flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:50%; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-bg-base)); color:var(--dsw-alias-brand-primary); font-size:11px; line-height:1; font-weight:650; }
.pc-t9Name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
.pc-t9Ext { flex:none; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:16px; white-space:nowrap; font-variant-numeric:tabular-nums; }
.pc-idleShell[data-layout-height="compact"] .pc-t9Results { gap:5px; margin-top:0; padding:1px 2px 3px; }
.pc-idleShell[data-layout-height="compact"] .pc-t9Result { gap:5px; min-height:32px; padding:2px 8px 2px 4px; font-size:11px; line-height:17px; }
.pc-idleShell[data-layout-height="compact"] .pc-t9Avatar { width:22px; height:22px; font-size:10px; }
.pc-idleShell[data-layout-height="compact"] .pc-t9Ext { font-size:10px; line-height:15px; }
.pc-idleShell[data-layout-height="compact"] .pc-dialerNumberLong { font-size:25px; line-height:44px; letter-spacing:.015em; }

/* v0.16.0 — local record search, rename, and explicit plaintext JSON backup. */
.pc-recordsSection { min-width:0; }
.pc-recordToolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
.pc-recordSearchBox { position:relative; display:flex; flex:1 1 220px; min-width:0; align-items:center; }
.pc-recordSearch { width:100%; min-height:38px; box-sizing:border-box; padding:7px 36px 7px 11px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; }
.pc-recordSearch::-webkit-search-cancel-button { appearance:none; display:none; }
.pc-recordSearch::placeholder { color:var(--dsw-alias-label-secondary); opacity:.9; }
.pc-recordSearch:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; border-color:var(--dsw-alias-brand-primary); }
.pc-recordSearchClear { flex:none; appearance:none; display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; padding:0; border:0; border-radius:50%; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:18px; line-height:1; cursor:pointer; }
.pc-recordSearchClear:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.pc-recordSearchClear:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.pc-recordSearchClear:disabled { opacity:.45; cursor:default; }
.pc-recordSearchBox .pc-recordSearchClear { position:absolute; right:4px; }
.pc-recordToolbarActions { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
.pc-recordSearchStatus { margin-top:6px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.6; overflow-wrap:anywhere; }
.pc-recordNotice, .pc-recordError { margin-top:8px; }
.pc-recordRename { display:flex; flex-direction:column; gap:5px; min-width:0; width:100%; }
.pc-recordRenameRow { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
.pc-recordRenameInput { flex:1 1 180px; min-width:0; min-height:36px; box-sizing:border-box; padding:6px 9px; border:1px solid var(--dsw-alias-border-l2); border-radius:9px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; }
.pc-recordRenameInput:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.pc-recordRenameHint { margin:0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.6; overflow-wrap:anywhere; }
.pc-recordImport { display:flex; flex-direction:column; gap:6px; min-width:0; margin-top:10px; padding:11px 12px; box-sizing:border-box; border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1)); border-radius:12px; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-layer-1)); }
.pc-recordImportHead { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; min-width:0; }
.pc-recordImportHead strong { min-width:0; font-size:13px; line-height:1.6; font-weight:650; overflow-wrap:anywhere; }
.pc-recordImportMeta { margin:0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.6; overflow-wrap:anywhere; }
.pc-recordImport .pc-hint { margin:0; font-size:11px; line-height:1.65; overflow-wrap:anywhere; }
.pc-recordImport .pc-recordError { margin-top:0; }
.pc-recordImportActions { display:flex; flex-wrap:wrap; align-items:center; gap:7px; margin-top:2px; }
.pc-recordImportConfirm { display:flex; flex-direction:column; gap:7px; padding:8px 9px; border:1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, var(--dsw-alias-border-l1)); border-radius:9px; background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pc-recordImportConfirm p { margin:0; color:var(--dsw-alias-label-primary); font-size:12px; line-height:1.65; overflow-wrap:anywhere; }
.pc-recordNoMatches { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
.pc-recordNoMatches .pc-hint { margin:0; }
.pc-idleShell[data-layout-width="narrow"] .pc-recordSearchBox { flex-basis:100%; }
.pc-idleShell[data-layout-width="narrow"] .pc-recordToolbarActions { width:100%; }
.pc-idleShell[data-layout-width="narrow"] .pc-recordToolbarActions .pc-button { flex:1 1 auto; }
@container (max-width: 380px) {
  .pc-recordToolbarActions .pc-button { flex:1 1 calc(50% - 4px); }
  .pc-recordRenameRow .pc-recordRenameInput { flex-basis:100%; }
  .pc-recordImportActions .pc-button { flex:1 1 auto; }
  .pc-recordSearch { font-size:13px; }
}

/* v0.17.0 — live call-time auto-interjection control; manual paths remain. */
.pc-optionButton[aria-pressed="true"] { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 42%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-base)); color:var(--dsw-alias-brand-primary); }
.pc-optionButton[aria-pressed="false"] { border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 48%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-base)); color:var(--dsw-alias-state-warn-primary); }
.pc-stageTagManual { border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 38%, var(--dsw-alias-border-l1)); color:var(--dsw-alias-state-warn-primary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }

/* v0.18.0 — optional preset telephone greeting and fixed quick-confirmation keys. */
.pc-greetingField { gap:7px; }
.pc-greetingLine { display:flex; flex-direction:column; gap:5px; min-width:0; }
.pc-greetingLine label { font-size:12px; line-height:1.6; color:var(--dsw-alias-label-secondary); }
.pc-greetingLine .pc-hint { margin:0; }
.pc-quickConfirm { display:flex; flex-direction:column; align-items:center; gap:5px; margin:5px 0 2px; padding:7px 9px 8px; box-sizing:border-box; border:1px dashed color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1)); border-radius:13px; background:color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, transparent); }
.pc-quickConfirmHint { margin:0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.55; text-align:center; overflow-wrap:anywhere; }
.pc-quickConfirmRow { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:8px; }
.pc-quickKey { appearance:none; display:inline-flex; align-items:center; gap:7px; min-height:40px; padding:5px 14px 5px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; font-weight:600; cursor:pointer; }
.pc-quickKey:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); }
.pc-quickKey:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-quickKey:disabled { opacity:.45; cursor:not-allowed; }
.pc-quickKeyCap { display:flex; flex:none; align-items:center; justify-content:center; width:28px; height:28px; border-radius:50%; background:var(--dsw-alias-bg-layer-2); font-size:14px; line-height:1; font-weight:600; font-variant-numeric:tabular-nums; }
.pc-quickKeyConfirm .pc-quickKeyCap { color:var(--dsw-alias-state-success-primary); background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, var(--dsw-alias-bg-base)); }
.pc-quickKeyCancel .pc-quickKeyCap { color:var(--dsw-alias-state-warn-primary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, var(--dsw-alias-bg-base)); }
.pc-idleShell[data-layout-width="narrow"] .pc-greetingLine { padding-left:0; }

/* v0.19.0 — real quick keypad mode, per-role/generated opening settings. */
.pc-keypadModes { display:flex; justify-content:center; flex-wrap:wrap; gap:5px; margin:0 auto 8px; padding:3px; width:fit-content; max-width:100%; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-base); }
.pc-keypadMode { appearance:none; min-height:32px; padding:5px 13px; border:1px solid transparent; border-radius:999px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:18px; cursor:pointer; }
.pc-keypadMode[aria-pressed="true"] { border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1)); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-brand-primary); font-weight:600; }
.pc-keypadMode:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-quickPad { display:flex; flex-direction:column; align-items:center; gap:8px; width:100%; max-width:360px; margin:0 auto; }
.pc-quickPadKeys { display:grid; grid-template-columns:repeat(2, minmax(112px, 1fr)); gap:12px; width:100%; max-width:300px; }
.pc-quickPadKey { appearance:none; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; min-height:112px; padding:12px 10px; box-sizing:border-box; border:1px solid var(--dsw-alias-border-l2); border-radius:24px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; cursor:pointer; transition:border-color .14s ease, background .14s ease, transform .1s ease; }
.pc-quickPadKey:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); }
.pc-quickPadKey:active:not(:disabled) { transform:scale(.98); }
.pc-quickPadKey:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.pc-quickPadKey:disabled { opacity:.45; cursor:not-allowed; }
.pc-quickPadDigit { font-size:36px; line-height:40px; font-weight:500; font-variant-numeric:tabular-nums; }
.pc-quickPadLabel { font-size:13px; line-height:20px; font-weight:600; }
.pc-quickKeyConfirm .pc-quickPadDigit { color:var(--dsw-alias-state-success-primary); }
.pc-quickKeyCancel .pc-quickPadDigit { color:var(--dsw-alias-state-warn-primary); }
.pc-quickPad .pc-keypadStatus { margin:0; min-height:0; }
@media (prefers-reduced-motion: reduce) {
  .pc-quickPadKey { transition:none; }
  .pc-quickPadKey:active:not(:disabled) { transform:none; }
}
`
