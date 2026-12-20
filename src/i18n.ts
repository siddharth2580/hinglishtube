import type { UiLanguage } from "./types";

export interface TranslationContent {
  nav: {
    summarize: string;
    savedNotes: string;
    about: string;
    faq: string;
    apiKeyBtn: string;
    apiKeyBtnAria: string;
    statusUsingKey: string;
    toggleThemeLight: string;
    toggleThemeDark: string;
  };
  apiKeyModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    providerLabel: string;
    longModeOnlyHint: string;
    apiKeyLabel: string;
    showKeyAria: string;
    hideKeyAria: string;
    helperPrefix: string;
    getKeyLinkText: string;
    rememberLabel: string;
    rememberSubtext: string;
    verifyAndSaveBtn: string;
    verifyingBtn: string;
    removeKeyBtn: string;
    cancelBtn: string;
    emptyKeyError: string;
    invalidKeyError: string;
    providerMismatchError: string;
    invalidKeyForProviderError: string;
    quotaWarning: string;
    rateLimitError: string;
    verifyRetryError: string;
    verifyNetworkError: string;
    savedToast: string;
    quotaSavedToast: string;
    removedToast: string;
    activeKeyStatus: string;
    storedSessionLabel: string;
    storedLocalLabel: string;
    expiredOrDeletedNotice: string;
    technicalDetailsShow: string;
    technicalDetailsHide: string;
  };
  home: {
    heroTitle: string;
    heroSubtitle: string;
    modeShort: string;
    modeLong: string;
    notesLanguageLabel: string;
    notesLanguageHinglish: string;
    notesLanguageEnglish: string;
    urlLabel: string;
    urlPlaceholder: string;
    clearLink: string;
    videoTitleLabel: string;
    videoTitleOptional: string;
    videoTitlePlaceholder: string;
    longVideoUrlLabel: string;
    longVideoUrlHelper: string;
    longVideoUrlPlaceholder: string;
    transcriptLabel: string;
    transcriptHelper: string;
    notesExtensionPrompt: string;
    notesExtensionLinkLabel: string;
    transcriptPlaceholder: string;
    getNotesBtn: string;
    processingBtn: string;
    analyzingBtn: string;
    stopBtn: string;
    stopGenerationAria: string;
    generationStopped: string;
    rateLimitWaitProgress: string;
    retryingBusyProgress: string;
    partialBadge: string;
    trySample: string;
    errorHeading: string;
    serviceBusyError: string;
    tryAgainBtn: string;
    dismissError: string;
    technicalDetailsShow: string;
    technicalDetailsHide: string;
    validationEmptyUrl: string;
    validationTranscriptInShort: string;
    validationInvalidYoutubeUrl: string;
    validationUrlInLong: string;
    validationShortTranscript: string;
    shortUnsupportedProvider: string;
    openApiKeyBtn: string;
    apiKeyRequiredToast: string;
    apiKeyRequiredInline: string;
    progressDefault: string;
    savedHeading: string;
    seeAll: string;
    clearAll: string;
    sectionsSuffix: string;
    modeShortBadge: string;
    modeLongBadge: string;
    hinglishBadge: string;
    englishBadge: string;
    savedToast: string;
    savedToastView: string;
    confirmDeleteTitle: string;
    confirmDeleteMessage: string;
    confirmClearTitle: string;
    confirmClearMessage: string;
    confirmCancel: string;
    confirmDeleteBtn: string;
    confirmClearBtn: string;
    overviewHeading: string;
    overviewSubheading: string;
    card1Title: string;
    card1Body: string;
    card2Title: string;
    card2Body: string;
    card3Title: string;
    card3Body: string;
  };
  rateLimitBanner: {
    limitReachedHeading: string;
    pausedHeading: string;
    reopenedTitle: string;
    nothingGeneratedMessage: string;
    midwayMessage: string;
    resetsInLabel: string;
    resetReachedReady: string;
    resetUnknownLabel: string;
    autoUnknownRetryLine: string;
    keepTabOpen: string;
    enterKeyNotice: string;
    completedPartsLabel: string;
    addApiKeyBtn: string;
    resumeBtn: string;
    tryAgainBtn: string;
    resumeOptionsAria: string;
    optionManual: string;
    optionAuto: string;
    cancelBtn: string;
    cancelAria: string;
  };
  notesCard: {
    copyAll: string;
    copied: string;
    downloadMd: string;
    watchOnYoutube: string;
    tabAll: string;
    tabSummary: string;
    tabNotes: string;
    tabTakeaways: string;
    transcriptSections: string;
    topicSections: string;
    keyTakeawaysLabel: string;
    summaryTitle: string;
    summaryPending: string;
    takeawaysTitle: string;
    keyTermsTitle: string;
    importantNotesTitle: string;
    retryBtn: string;
    retryingBtn: string;
    failedSegmentFallback: string;
    partLabel: string;
    transcriptModeLabel: string;
    partsSingular: string;
    partsPlural: string;
    notesTagHinglish: string;
    notesTagEnglish: string;
    clearResultBtn: string;
    clearResultHelper: string;
    closeResultAria: string;
    resultClearedToast: string;
    stopBtn: string;
    stopGenerationAria: string;
    partialStoppedBadge: string;
    continueBtn: string;
    continueResumeFailedToast: string;
    technicalDetailsShow: string;
    technicalDetailsHide: string;
  };
  exportMenu: {
    downloadButton: string;
    markdownOption: string;
    plainTextOption: string;
    pdfOption: string;
    copyClipboardOption: string;
    shareButton: string;
    copiedToast: string;
    copyFailedToast: string;
  };
  savedPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterShort: string;
    filterLong: string;
    modeShortBadge: string;
    modeLongBadge: string;
    partialBadge: string;
    downloadAllNotes: string;
    importBackup: string;
    importInvalidError: string;
    importAllDuplicates: string;
    importAddedPrefix: string;
    importAddedNotesWord: string;
    importSkippedSuffix: string;
    clearAll: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    noMatchesTitle: string;
    noMatchesBody: string;
    noFilterMatchesTitle: string;
    noFilterMatchesBody: string;
    showAllNotesBtn: string;
    sectionsCount: string;
    openNote: string;
    deleteAriaPrefix: string;
  };
  detailPage: {
    backToSaved: string;
    notFoundTitle: string;
    notFoundBody: string;
    goHome: string;
    goSaved: string;
    partialStoppedBadge: string;
    continueBtn: string;
  };
  notFound: {
    title: string;
    subtitle: string;
    backHomeBtn: string;
  };
  footer: {
    brandDescription: string;
    productCol: string;
    legalCol: string;
    connectCol: string;
    websiteLink: string;
    notesExtensionLink: string;
    termsLink: string;
    privacyLink: string;
    copyright: string;
    studioCredit: string;
    feedbackNote: string;
  };
  about: {
    pageTitle: string;
    pageSubtitle: string;
    whatTitle: string;
    whatBody: string;
    whyTitle: string;
    whyBody: string;
    howTitle: string;
    howSteps: Array<{ title: string; body: string }>;
    modesTitle: string;
    modesShortTitle: string;
    modesShortBody: string;
    modesLongTitle: string;
    modesLongBody: string;
    notesExtTitle: string;
    notesExtBody: string;
    notesExtNote: string;
    notesExtCta: string;
    featuresTitle: string;
    featuresList: string[];
    tipsTitle: string;
    tipsList: string[];
    limitsTitle: string;
    limitsList: string[];
    creatorTitle: string;
    creatorBody: string;
    connectTitle: string;
    connectBody: string;
  };
  terms: {
    pageTitle: string;
    lastUpdated: string;
    tocTitle: string;
    sections: Array<{ id: string; title: string; paragraphs: string[] }>;
  };
  privacy: {
    pageTitle: string;
    lastUpdated: string;
    tocTitle: string;
    sections: Array<{ id: string; title: string; paragraphs: string[] }>;
  };
  faq: {
    badgeLabel: string;
    pageTitle: string;
    pageSubtitle: string;
    socialLinkLabel: string;
    stillQuestionsTitle: string;
    stillQuestionsBody: string;
    items: Array<{
      id: string;
      question: string;
      answer: string;
      hasFooterSocialLink?: boolean;
    }>;
  };
}

export const TRANSLATIONS: Record<UiLanguage, TranslationContent> = {
  en: {
    nav: {
      summarize: "Summarize",
      savedNotes: "Saved Notes",
      about: "About",
      faq: "FAQ",
      apiKeyBtn: "API key",
      apiKeyBtnAria: "API key settings",
      statusUsingKey: "Using your API key ({provider})",
      toggleThemeLight: "Switch to light mode",
      toggleThemeDark: "Switch to dark mode",
    },
    apiKeyModal: {
      title: "Add your API key",
      subtitle:
        "Choose your AI provider and paste your API key. It stays in your browser and is verified before saving.",
      closeAria: "Close API key dialog",
      providerLabel: "AI Provider",
      longModeOnlyHint:
        "This provider works in Long video mode (paste any video, lecture, class recording, meeting or podcast transcript). Short video mode needs a YouTube link and works only with Google Gemini API keys.",
      apiKeyLabel: "API key",
      showKeyAria: "Show key",
      hideKeyAria: "Hide key",
      helperPrefix: "Create or copy a key from {provider}:",
      getKeyLinkText: "Get API key",
      rememberLabel: "Remember on this device",
      rememberSubtext:
        "By default your key clears when this browser tab closes. Only enable this on your personal device.",
      verifyAndSaveBtn: "Verify and save",
      verifyingBtn: "Verifying...",
      removeKeyBtn: "Remove key",
      cancelBtn: "Close",
      emptyKeyError: "Please paste an API key first.",
      invalidKeyError:
        "This API key is invalid or not verified. Please check the key and the selected provider.",
      providerMismatchError:
        "This key does not belong to {provider}. Please paste a valid {provider} API key, or select the correct provider.",
      invalidKeyForProviderError:
        "This API key is invalid for {provider}. Please paste a valid {provider} key.",
      quotaWarning: "This key is valid but has no available quota right now.",
      rateLimitError:
        "Too many verification attempts. Please wait a bit before trying again.",
      verifyRetryError: "Could not verify this key right now. Please try again.",
      verifyNetworkError: "Network error while checking your key. Please try again.",
      savedToast: "API key verified and saved ({provider}).",
      quotaSavedToast: "API key saved (no available quota right now).",
      removedToast: "API key removed from this browser.",
      activeKeyStatus: "Using your API key ({provider})",
      storedSessionLabel: "This tab only",
      storedLocalLabel: "Saved on device",
      expiredOrDeletedNotice:
        "Your last saved API key is invalid, expired or deleted. Please create a new key from your provider and paste it here, or paste a key you have already created.",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Hide technical details",
    },
    home: {
      heroTitle: "Turn any video or transcript into crisp study notes.",
      heroSubtitle:
        "Choose Short video for a YouTube link (Google Gemini API key only), or Long video to paste the transcript of any video, lecture, class recording, meeting or podcast with any supported provider.",
      modeShort: "Short video",
      modeLong: "Long video",
      notesLanguageLabel: "Notes language:",
      notesLanguageHinglish: "Hinglish",
      notesLanguageEnglish: "English",
      urlLabel: "YouTube video link",
      urlPlaceholder: "https://www.youtube.com/watch?v=...",
      clearLink: "Clear link",
      videoTitleLabel: "Video title",
      videoTitleOptional: "(optional)",
      videoTitlePlaceholder: "e.g., CS50 Lecture 1 — C Programming",
      longVideoUrlLabel: "Video link (optional)",
      longVideoUrlHelper: "Add the YouTube link to open the video from your notes.",
      longVideoUrlPlaceholder: "https://www.youtube.com/watch?v=...",
      transcriptLabel: "Paste any transcript here",
      transcriptHelper:
        "Paste the transcript of any video, lecture, class recording, meeting or podcast (works with Google Gemini, OpenAI, Anthropic, OpenRouter, and Groq). On YouTube, click '...more' -> 'Show transcript', copy, and paste here.",
      notesExtensionPrompt:
        "No transcript? Record your class with the Notes Chrome extension to get a timestamped transcript.",
      notesExtensionLinkLabel: "Get Notes extension",
      transcriptPlaceholder:
        "Paste copied transcript lines here (with or without timestamps)...",
      getNotesBtn: "Get Notes",
      processingBtn: "Processing...",
      analyzingBtn: "Generating Notes...",
      stopBtn: "Stop",
      stopGenerationAria: "Stop generation",
      generationStopped: "Generation stopped.",
      rateLimitWaitProgress: "Rate limit pause — retrying automatically in {time}...",
      retryingBusyProgress: "AI service is busy, retrying ({attempt} of {max})...",
      partialBadge: "Partial",
      trySample: "Try a sample link:",
      errorHeading: "Unable to process request",
      serviceBusyError:
        "The AI service is currently busy. This is temporary and not caused by your link or API key. Please try again in a few minutes.",
      tryAgainBtn: "Try again",
      dismissError: "Dismiss error",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Hide technical details",
      validationEmptyUrl: "Please paste a valid YouTube video link first.",
      validationTranscriptInShort:
        "This looks like a transcript, not a short video link. Please paste a YouTube video link here, or switch to Long video mode to paste a transcript.",
      validationInvalidYoutubeUrl:
        "This is not a valid YouTube video link. Please paste a link like https://www.youtube.com/watch?v=...",
      validationUrlInLong:
        "This looks like a video link, not a transcript. Please paste the full transcript text here, or switch to Short video mode to use a link.",
      validationShortTranscript:
        "Please paste at least 200 characters of transcript text so meaningful notes can be generated.",
      shortUnsupportedProvider:
        "Short video mode works only with Google Gemini API keys (the only supported provider that can analyze a video directly from its link). Please switch to Google Gemini, or use Long video mode and paste any transcript.",
      openApiKeyBtn: "Open API key settings",
      apiKeyRequiredToast: "Please add your API key to generate notes.",
      apiKeyRequiredInline:
        "Please add and verify your own API key before generating notes.",
      progressDefault: "Analyzing content and writing notes...",
      savedHeading: "Saved Notes",
      seeAll: "See all",
      clearAll: "Clear all",
      sectionsSuffix: "sections",
      modeShortBadge: "Short",
      modeLongBadge: "Long",
      hinglishBadge: "Hinglish",
      englishBadge: "English",
      savedToast: "Saved to Saved Notes",
      savedToastView: "View",
      confirmDeleteTitle: "Delete saved note?",
      confirmDeleteMessage:
        "This will permanently remove this note from your browser storage.",
      confirmClearTitle: "Clear all saved notes?",
      confirmClearMessage:
        "All saved notes in this browser will be deleted. This action cannot be undone.",
      confirmCancel: "Cancel",
      confirmDeleteBtn: "Delete",
      confirmClearBtn: "Clear all",
      overviewHeading: "Structured notes built for quick revision",
      overviewSubheading:
        "Works cleanly for lectures, coding tutorials, podcasts, and explainers",
      card1Title: "Focused Summary & TLDR",
      card1Body:
        "Get the core takeaway in one glance followed by a crisp summary written in your chosen notes language.",
      card2Title: "Timestamped Important Notes",
      card2Body:
        "Organized topic headings, clean bullet points, and timestamps so you can jump back to key moments fast.",
      card3Title: "Saved Locally & Ready to Export",
      card3Body:
        "Notes stay saved in your browser until you delete them, and export cleanly to Markdown or your clipboard.",
    },
    rateLimitBanner: {
      limitReachedHeading: "Limit reached",
      pausedHeading: "Generation paused",
      reopenedTitle: "Resume your paused notes",
      nothingGeneratedMessage:
        "Limit reached. Notes and summary can't be generated right now. Please try again after your API key limit resets.",
      midwayMessage:
        "Limit reached. Your work is paused. Completed parts are saved. When your limit resets, click Resume to continue from where it stopped.",
      resetsInLabel: "Resets in {time}",
      resetReachedReady: "Reset time reached — ready to resume.",
      resetUnknownLabel: "Reset time unknown, try again later.",
      autoUnknownRetryLine: "Next automatic retry in {time} (attempt {count} of {max})",
      keepTabOpen: "Keep this tab open",
      enterKeyNotice: "Enter your API key in Settings to resume your paused notes.",
      completedPartsLabel: "Completed: {x} of {y} parts saved.",
      addApiKeyBtn: "Add API key",
      resumeBtn: "Resume",
      tryAgainBtn: "Try again",
      resumeOptionsAria: "Resume options",
      optionManual: "Resume manually",
      optionAuto: "Auto-resume after limit resets",
      cancelBtn: "Cancel",
      cancelAria: "Discard paused job",
    },
    notesCard: {
      copyAll: "Copy",
      copied: "Copied",
      downloadMd: "Download Markdown",
      watchOnYoutube: "Open video",
      tabAll: "All Sections",
      tabSummary: "Summary",
      tabNotes: "Important Notes",
      tabTakeaways: "Takeaways",
      transcriptSections: "transcript sections",
      topicSections: "topic sections",
      keyTakeawaysLabel: "key takeaways",
      summaryTitle: "Summary",
      summaryPending: "Overall summary will appear once all transcript parts finish.",
      takeawaysTitle: "Key Takeaways",
      keyTermsTitle: "Key Terms Explained",
      importantNotesTitle: "Important Notes",
      retryBtn: "Retry",
      retryingBtn: "Retrying...",
      failedSegmentFallback: "This segment failed after 3 attempts.",
      partLabel: "Part",
      transcriptModeLabel: "Transcript mode",
      partsSingular: "part",
      partsPlural: "parts",
      notesTagHinglish: "Hinglish Notes",
      notesTagEnglish: "English Notes",
      clearResultBtn: "Clear result",
      clearResultHelper: "Your note stays saved in Saved Notes.",
      closeResultAria: "Close result",
      resultClearedToast: "Result cleared. Your note stays in Saved Notes.",
      stopBtn: "Stop",
      stopGenerationAria: "Stop generation",
      partialStoppedBadge: "Partial: stopped at part {x} of {y}",
      continueBtn: "Continue",
      continueResumeFailedToast:
        "Transcript not available in this session. Paste the transcript again in Long video mode to resume from cached parts.",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Hide technical details",
    },
    exportMenu: {
      downloadButton: "Download",
      markdownOption: "Markdown (.md)",
      plainTextOption: "Plain text (.txt)",
      pdfOption: "PDF (.pdf)",
      copyClipboardOption: "Copy to clipboard",
      shareButton: "Share",
      copiedToast: "Copied to clipboard",
      copyFailedToast: "Could not copy to clipboard",
    },
    savedPage: {
      title: "Saved Notes",
      subtitle:
        "All your generated study notes stored locally on this device, sorted newest first.",
      searchPlaceholder: "Search saved notes by title, channel, or summary...",
      filterAll: "All",
      filterShort: "Short",
      filterLong: "Long",
      modeShortBadge: "Short",
      modeLongBadge: "Long",
      partialBadge: "Partial",
      downloadAllNotes: "Download all notes",
      importBackup: "Import backup",
      importInvalidError:
        "Could not read that backup file. Please choose a valid HinglishTube JSON backup.",
      importAllDuplicates: "All notes in this backup are already saved.",
      importAddedPrefix: "Imported",
      importAddedNotesWord: "note(s)",
      importSkippedSuffix: "already saved skipped",
      clearAll: "Clear all",
      emptyTitle: "No saved notes yet",
      emptyBody:
        "Generate notes from a short YouTube video link (Google Gemini) or any pasted transcript in Long video mode on the home page, and they will stay saved here.",
      emptyCta: "Create your first note",
      noMatchesTitle: "No matching notes",
      noMatchesBody: "Try a different keyword or clear the search box.",
      noFilterMatchesTitle: "No notes in this filter",
      noFilterMatchesBody:
        "There are no saved notes under this filter yet. Switch back to All or create a new note.",
      showAllNotesBtn: "Show all notes",
      sectionsCount: "sections",
      openNote: "Open note",
      deleteAriaPrefix: "Delete",
    },
    detailPage: {
      backToSaved: "Back to Saved Notes",
      notFoundTitle: "Saved note not found",
      notFoundBody:
        "This note may have been deleted from your browser storage or the link is invalid.",
      goHome: "Go to Summarize",
      goSaved: "View Saved Notes",
      partialStoppedBadge: "Partial: stopped at part {x} of {y}",
      continueBtn: "Continue",
    },
    notFound: {
      title: "Page not found",
      subtitle: "The page you are looking for does not exist or has been moved.",
      backHomeBtn: "Back to Home",
    },
    footer: {
      brandDescription:
        "HinglishTube is a product of Siddharth Productions. Turn YouTube videos and transcripts into clean, timestamped study notes in Hinglish or English.",
      productCol: "Product",
      legalCol: "Legal",
      connectCol: "Connect",
      websiteLink: "Website",
      notesExtensionLink: "Notes Extension",
      termsLink: "Terms & Conditions",
      privacyLink: "Privacy Policy",
      copyright: "© 2026 Siddharth Productions. All rights reserved.",
      studioCredit: "A Siddharth Production",
      feedbackNote: "Want to connect or share feedback? Reach out on social media.",
    },
    about: {
      pageTitle: "About HinglishTube",
      pageSubtitle:
        "A fast, distraction-free study companion that converts YouTube videos and any transcript into structured Hinglish or English notes.",
      whatTitle: "What HinglishTube is",
      whatBody:
        "HinglishTube is a web application built to help students, developers, and lifelong learners convert YouTube videos, lectures, class recordings, meetings, podcasts, and talks into organized study notes. Instead of scrubbing through long timelines to revise what you watched, you get a concise summary, timestamped topic notes, key takeaways, and explained terminology in either conversational Roman Hinglish or clear English.",
      whyTitle: "Why it exists",
      whyBody:
        "Most learners in India and around the world understand concepts fastest when notes read the way we naturally think and revise — clear English terminology blended with conversational Hindi (Hinglish), or crisp structured English. Watching a 2-hour lecture is easy once, but revising it later without clean notes takes hours. HinglishTube solves that gap in seconds.",
      howTitle: "How it works",
      howSteps: [
        {
          title: "1. Choose Short or Long video",
          body: "Select Short video to analyze a YouTube link directly (Google Gemini API key only), or switch to Long video to paste the transcript of any video, lecture, class recording, meeting or podcast using any supported provider.",
        },
        {
          title: "2. Paste a YouTube link or any transcript",
          body: "In Short video mode, paste a public YouTube link. In Long video mode, paste any transcript — from YouTube ('Show transcript'), a lecture, class recording, meeting, or podcast. Our parser automatically cleans timestamps and removes hidden formatting text.",
        },
        {
          title: "3. Your AI provider generates structured notes",
          body: "Our backend sends your YouTube link (with Google Gemini) or chunked transcript (with Google Gemini, OpenAI, Anthropic, OpenRouter, or Groq) using your API key to generate a TLDR, cohesive summary, timestamped important notes, key takeaways, and key terms in Hinglish or English.",
        },
        {
          title: "4. Read, copy, download, or save the notes",
          body: "View your notes in a clean two-column layout, copy or download them as Markdown files, and revisit them anytime from your browser's Saved Notes library.",
        },
      ],
      modesTitle: "Short vs Long video explained",
      modesShortTitle: "Short video mode",
      modesShortBody:
        "Needs a public YouTube link and works only with Google Gemini API keys — Google Gemini is the only supported provider that can analyze a video directly from its link. Best for quick explainers, coding overviews, and short talks.",
      modesLongTitle: "Long video mode",
      modesLongBody:
        "Works with every supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) and is not limited to YouTube. Paste the transcript of any video, lecture, class recording, meeting or podcast — our parser processes long text reliably in ~8,000-word chunks with live streaming and per-chunk caching. You can also add an optional YouTube link if you want an Open video link and clickable timestamps.",
      notesExtTitle: "No transcript? Use the Notes extension",
      notesExtBody:
        "Notes is a free Chrome extension (desktop Chrome only) that records the audio of an online class tab in the background and creates a complete, timestamped transcript. It is built for LMS and class recordings that do not provide transcripts. It works with your own Google Gemini API key, and the audio is sent directly from your browser to Google, not through our server. When the recording ends, copy the transcript and paste it into Long video mode here to get notes.",
      notesExtNote:
        "Live streams are not supported, and some course platforms that use DRM may block audio capture. Use it only for content you are authorized to access, for personal study.",
      notesExtCta: "Get Notes extension",
      featuresTitle: "Key Features",
      featuresList: [
        "Dual-mode workflow: direct YouTube link in Short mode (Google Gemini only) and chunked transcript notes for any video, lecture, class recording, meeting or podcast in Long mode (all 5 supported providers).",
        "Independent output language choice (Roman Hinglish or English) plus a full EN / HI website interface toggle.",
        "Smart YouTube transcript cleaner that automatically strips glued accessibility labels (like '44 seconds' or '1 minute, 9 seconds'), noise tags, and preserves timestamps.",
        "Live Server-Sent Events (SSE) streaming with sequential chunk processing, automatic rate-limit fallback, and per-chunk retry.",
        "Local browser storage for Saved Notes and chunk caching, plus one-click Copy and Download Markdown export.",
        "Responsive edge-to-edge layout with light and dark modes.",
      ],
      tipsTitle: "Tips for best results",
      tipsList: [
        "In Long video mode, add an optional Video title if you want your saved note organized cleanly right away.",
        "Paste any transcript — from lectures, class recordings, meetings, podcasts, or YouTube's 'Show transcript' panel — timestamps do not need manual cleanup.",
        "Use the Notes language toggle to get Roman Hinglish explanations for complex English technical lectures, or pure English for formal documentation.",
        "Download finished notes as .md files to import directly into Notion, Obsidian, or GitHub study repositories.",
      ],
      limitsTitle: "Limitations",
      limitsList: [
        "AI-generated notes can contain mistakes or miss nuance — always verify critical facts, code, or formulas against the original source.",
        "Short video mode accepts only public YouTube videos and requires a Google Gemini API key (private, unlisted, or age-restricted videos cannot be accessed). Long video mode works with every supported provider and accepts any transcript.",
        "Output quality depends directly on the original video's audio clarity or the accuracy of its captions/transcript.",
      ],
      creatorTitle: "About the creator",
      creatorBody:
        "HinglishTube is built and maintained by Siddharth Sharma under Siddharth Productions.",
      connectTitle: "Connect",
      connectBody:
        "For questions, feedback, or collaboration, please connect with me on social media.",
    },
    terms: {
      pageTitle: "Terms & Conditions",
      lastUpdated: "Last updated: December 2026",
      tocTitle: "On this page",
      sections: [
        {
          id: "acceptance",
          title: "1. Acceptance of Terms",
          paragraphs: [
            "HinglishTube is operated by Siddharth Productions (operator of HinglishTube). By accessing or using HinglishTube, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please discontinue using the service.",
          ],
        },
        {
          id: "service",
          title: "2. Description of the Service",
          paragraphs: [
            "HinglishTube is a web tool operated by Siddharth Productions (operator of HinglishTube) that generates AI-written summaries, timestamped study notes, takeaways, and key term explanations using your own API key. Short video mode accepts public YouTube video links and works only with Google Gemini API keys (the only supported provider that can analyze a video directly from its link). Long video mode is not limited to YouTube: it accepts any user-provided transcript (such as from any video, lecture, class recording, meeting or podcast) and works with every supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, and Groq).",
          ],
        },
        {
          id: "acceptable-use",
          title: "3. Acceptable Use",
          paragraphs: [
            "You may use HinglishTube strictly for lawful personal, study, research, and educational purposes. You agree not to abuse the service, attempt to bypass rate limits, disrupt or overload the backend, automate bulk scraping, or use the application for any unlawful purpose. Do not share or resell recorded or transcribed course material.",
          ],
        },
        {
          id: "copyright",
          title: "4. Content & Copyright",
          paragraphs: [
            "You are solely responsible for ensuring that you have the right to submit and process any YouTube links or transcripts you enter into HinglishTube.",
            "All underlying videos, audio, captions, and transcripts belong to their respective creators and copyright holders. Siddharth Productions (operator of HinglishTube) claims no ownership over third-party video content and is not affiliated with, sponsored by, or endorsed by YouTube or any AI provider.",
          ],
        },
        {
          id: "ai-disclaimer",
          title: "5. AI-Generated Content Disclaimer",
          paragraphs: [
            "All summaries, notes, translations, and term explanations are generated automatically by artificial intelligence models and are provided 'as is'. AI outputs may contain inaccuracies, omissions, or misinterpretations. Always verify important technical, medical, legal, academic, or financial details against the original video.",
          ],
        },
        {
          id: "availability",
          title: "6. No Warranty & Service Availability",
          paragraphs: [
            "HinglishTube is provided on an 'as is' and 'as available' basis without warranties of any kind, whether express or implied. Siddharth Productions (operator of HinglishTube) does not guarantee uninterrupted uptime, error-free processing, or permanent availability. Features or usage limits may be modified, restricted, or discontinued at any time without prior notice.",
          ],
        },
        {
          id: "liability",
          title: "7. Limitation of Liability",
          paragraphs: [
            "To the maximum extent permitted by applicable law, Siddharth Productions (operator of HinglishTube) shall not be liable for any direct, indirect, incidental, special, or consequential damages resulting from your use of, or inability to use, the service or reliance on any generated notes.",
          ],
        },
        {
          id: "third-party",
          title: "8. Third-Party Services & Your API Key",
          paragraphs: [
            "HinglishTube relies on third-party infrastructure and APIs, including the AI provider whose API key you use and YouTube for public video references. You are solely responsible for safeguarding your API key, complying with your AI provider's terms and policies, and any usage, quotas, or charges incurred under your key.",
            "Your use of YouTube links and AI provider APIs remains subject to YouTube's and your chosen AI provider's own terms of service and policies.",
            "The Notes Chrome extension is a separate companion tool by Siddharth Productions with its own privacy practices. You must use it only for content you are authorized to access and must follow your course platform's terms.",
          ],
        },
        {
          id: "changes",
          title: "9. Changes to Terms",
          paragraphs: [
            "These Terms & Conditions may be updated periodically. Any updates will be reflected by the 'Last updated' date at the top of this page. Continued use of the service after changes are posted constitutes acceptance of the revised terms.",
          ],
        },
        {
          id: "contact",
          title: "10. Contact",
          paragraphs: [
            "If you have questions about these Terms & Conditions, please contact Siddharth Productions (operator of HinglishTube) via the social media links listed in the footer or on the About page.",
          ],
        },
      ],
    },
    privacy: {
      pageTitle: "Privacy Policy",
      lastUpdated: "Last updated: December 2026",
      tocTitle: "On this page",
      sections: [
        {
          id: "overview",
          title: "1. Overview & No User Accounts",
          paragraphs: [
            "HinglishTube is operated by Siddharth Productions (operator of HinglishTube). HinglishTube does not require sign-up, login, or user accounts, and we do not ask for or store your name, email address, or password inside the application.",
          ],
        },
        {
          id: "data-processed",
          title: "2. Information You Submit",
          paragraphs: [
            "When you submit a YouTube video link (in Short video mode, processed only via your Google Gemini API key) or paste any transcript text — from a video, lecture, class recording, meeting or podcast — with an optional video title (in Long video mode, processed via Google Gemini, OpenAI, Anthropic, OpenRouter, or Groq), that input is sent to our server and forwarded to the AI provider corresponding to your API key solely to generate your requested notes. An optional YouTube link added in Long mode is stored only in your note and is never sent to the AI provider.",
            "Siddharth Productions (operator of HinglishTube) does not store your submitted links, transcripts, or generated notes in any server database.",
          ],
        },
        {
          id: "local-storage",
          title: "3. Browser Storage (On Your Device)",
          paragraphs: [
            "Your Saved Notes, cached transcript chunks, website language preference (EN / HI), and light/dark theme choice stay exclusively inside your own web browser's storage on your device.",
            "Because saved notes remain on your device, they are not uploaded to any database operated by Siddharth Productions (operator of HinglishTube). You can delete individual saved notes or clear all saved notes anytime inside the app, or remove everything via your browser's site data settings.",
          ],
        },
        {
          id: "api-key",
          title: "4. How Your API Key Is Handled",
          paragraphs: [
            "Your API key is stored only in your browser: in sessionStorage by default (so it clears when the tab closes), or in localStorage only if you explicitly select 'Remember on this device'. Never choose 'Remember on this device' on shared or public computers.",
            "Your key is sent per request in HTTP headers to our server solely to make that request to your chosen AI provider. It is held in memory only during that call, is never stored on our server, is never included in saved notes or backups, and is redacted from error logs. You can click 'Remove key' anytime to delete it from your browser.",
          ],
        },
        {
          id: "no-selling-ads",
          title: "5. No Data Selling or Advertising",
          paragraphs: [
            "Siddharth Productions (operator of HinglishTube) does not sell, rent, or trade your data. HinglishTube does not run third-party advertising networks.",
          ],
        },
        {
          id: "logs",
          title: "6. Hosting & Technical Logs",
          paragraphs: [
            "Like most web applications, our hosting provider and server runtime may generate standard technical request and error logs (such as request timestamps, HTTP status codes, and redacted diagnostics) needed to keep the service reliable and prevent abuse.",
            "We use privacy-friendly analytics to count visits, countries and devices. It does not use cookies for tracking and does not collect your links, transcripts, notes or API keys.",
          ],
        },
        {
          id: "provider-privacy",
          title: "7. AI Provider Processing",
          paragraphs: [
            "Content sent to your chosen AI provider for note generation (the YouTube video link in Short mode with Google Gemini, or the pasted transcript text in Long mode with any supported provider) is processed by that AI provider according to its own Privacy Policy and API terms.",
          ],
        },
        {
          id: "notes-extension",
          title: "8. Notes Extension",
          paragraphs: [
            "Notes extension: it is a separate tool. It stores your API key and transcripts in your browser and sends audio directly from your browser to Google using your own key. It does not send audio to our servers. HinglishTube only receives a transcript if you paste it here.",
          ],
        },
        {
          id: "children",
          title: "9. Children's Privacy",
          paragraphs: [
            "HinglishTube is not intended for children under the age of 13, and Siddharth Productions (operator of HinglishTube) does not knowingly collect personal information from children under 13.",
          ],
        },
        {
          id: "contact",
          title: "10. Contact & Policy Changes",
          paragraphs: [
            "Siddharth Productions (operator of HinglishTube) may revise this Privacy Policy when the app changes, updating the 'Last updated' date at the top of this page. For privacy questions or feedback, please reach out through the social media links in the footer or About page.",
          ],
        },
      ],
    },
    faq: {
      badgeLabel: "FAQ",
      pageTitle: "Frequently Asked Questions",
      pageSubtitle:
        "Clear answers about how HinglishTube works, video modes, transcripts, saved notes, and privacy.",
      socialLinkLabel: "View social media links in the footer",
      stillQuestionsTitle: "Still have questions?",
      stillQuestionsBody:
        "Can't find your answer? Reach out to me on social media.",
      items: [
        {
          id: "what-is-hinglishtube",
          question: "What is HinglishTube?",
          answer:
            "A tool that turns YouTube links (Short mode, Google Gemini only) or any pasted video, lecture, class recording, meeting or podcast transcript (Long mode, all supported providers) into a summary, timestamped notes, key takeaways, and key terms using AI.",
        },
        {
          id: "need-api-key",
          question: "Do I need an API key?",
          answer:
            "Yes. To use HinglishTube you add your own API key from an AI provider. You pay for or use the free quota of your own key, and your usage never affects other people.",
        },
        {
          id: "supported-providers",
          question: "Which providers are supported?",
          answer:
            "Google Gemini, OpenAI, Anthropic, OpenRouter and Groq. Short video mode works only with Google Gemini API keys. Long video mode works with every supported provider.",
        },
        {
          id: "any-provider-key",
          question: "Can I use a key from any provider?",
          answer:
            "You can use a key from any supported provider, but it must match the provider you selected. For example, a Google Gemini key works only when Google Gemini is selected. If the key belongs to a different provider, you will see an error naming the provider you selected.",
        },
        {
          id: "key-wrong-provider",
          question: "Why does it say my key does not belong to the selected provider?",
          answer:
            "Each provider issues keys in its own format. Select the provider that issued your key, paste the key again, and verify.",
        },
        {
          id: "short-mode-api-key",
          question: "Which API key do I need for Short video mode?",
          answer:
            "Short video mode needs a Google Gemini API key, because it analyzes the YouTube video directly from its link.",
        },
        {
          id: "short-mode-unsupported-key",
          question: "Why does Short video mode not work with my key?",
          answer:
            "Short video mode works only with Google Gemini API keys, the only supported provider that can analyze a video directly from its link. If you use OpenAI, Anthropic, OpenRouter or Groq, switch to Long video mode and paste any transcript instead.",
        },
        {
          id: "is-api-key-safe",
          question: "Is my API key safe?",
          answer:
            "Your key is stored only in your browser. It is sent to our server only to make your request and is not stored or logged. Use Remove key anytime, and avoid saving it on shared computers.",
        },
        {
          id: "invalid-api-key",
          question: "What if my key is invalid?",
          answer:
            "You will see an error when saving or generating. Check the key and the selected provider, and make sure it has available quota.",
        },
        {
          id: "deleted-or-expired-key",
          question: "What if I deleted my API key or it expired?",
          answer:
            "If the key you saved earlier was deleted, revoked or has expired, HinglishTube shows a message asking for a new one. Create a new key from your provider and paste it in the API key dialog, or paste a key you have already created. Your saved notes are not affected.",
        },
        {
          id: "lose-notes-if-key-stops",
          question: "Do I lose my notes if my key stops working?",
          answer:
            "No. Saved notes are stored in your browser and do not depend on your API key. In Long mode, completed parts are kept and you can continue after adding a valid key.",
        },
        {
          id: "short-vs-long",
          question: "What is the difference between Short and Long video mode?",
          answer:
            "Short mode needs a YouTube link and works only with Google Gemini API keys to analyze the video directly. Long mode works with every supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) and is not limited to YouTube — paste the transcript of any video, lecture, class recording, meeting or podcast and get notes.",
        },
        {
          id: "long-mode-non-youtube",
          question: "Can I use Long video mode for videos that are not on YouTube?",
          answer:
            "Yes. Paste the transcript of any video, lecture, class recording or meeting, and choose any supported provider.",
        },
        {
          id: "how-to-get-transcript",
          question: "How do I get a video's transcript?",
          answer:
            "You can paste a transcript from any source — a lecture, class recording, meeting, podcast, or video. For YouTube videos, open the video, click '...more' under the description, choose 'Show transcript', select all the text, copy it, and paste it into the Long video box.",
        },
        {
          id: "class-video-no-transcript",
          question: "What if my class video has no transcript?",
          answer:
            "Use the Notes Chrome extension. It records the class audio and creates a timestamped transcript, which you can paste into Long video mode.",
        },
        {
          id: "notes-extension-mobile",
          question: "Does the Notes extension work on mobile?",
          answer: "No. It works on Chrome for desktop only.",
        },
        {
          id: "mode-mismatch",
          question:
            "What happens if I paste a transcript in Short video mode, or a link in Long video mode?",
          answer:
            "The app shows an error and asks you to switch to the right mode. Short mode accepts only YouTube links (Google Gemini API key only), and Long mode accepts any pasted transcript (with all supported providers).",
        },
        {
          id: "long-mode-video-link",
          question: "Can I add the video link in Long mode?",
          answer:
            "Yes. Paste the YouTube link in the optional field and your notes will include an Open video link and clickable timestamps.",
        },
        {
          id: "separate-short-long",
          question: "Are my Short and Long video notes kept separately?",
          answer:
            "Yes. Each result and saved note is tagged as Short or Long, and the Saved Notes page lets you filter by All, Short, or Long.",
        },
        {
          id: "english-notes",
          question: "Can I get notes in English instead of Hinglish?",
          answer:
            "Yes. Use the 'Notes language' selector near the input. The default is Hinglish.",
        },
        {
          id: "other-languages",
          question: "Does it work with videos in other languages?",
          answer:
            "Yes. The video or transcript can be in any language, and the notes are written in your chosen notes language.",
        },
        {
          id: "save-or-share",
          question: "How can I save or share my notes?",
          answer:
            "Open any saved note and use Download to save it as Markdown, TXT, or PDF, or use Share to send it. You can also back up all notes from the Saved Notes page.",
        },
        {
          id: "clear-input-keeps-notes",
          question:
            "If I clear the link or transcript box, will my notes disappear?",
          answer:
            "No. Clearing the input box does not remove the generated result. Every finished note is also saved automatically in Saved Notes, where you can open, download, or delete it anytime.",
        },
        {
          id: "auto-save-notes",
          question: "Are my notes saved automatically?",
          answer:
            "Yes. When a summary is generated, it is saved in your browser automatically. It stays there until you delete it or clear your browser data.",
        },
        {
          id: "clear-result-screen",
          question: "How do I remove the result from the screen?",
          answer:
            "Use the 'Clear result' button on the result card. This only clears the screen. The saved note remains in Saved Notes.",
        },
        {
          id: "close-generated-result",
          question: "How do I close a generated result?",
          answer:
            "Click the X button at the top-right corner of the result card, or use 'Clear result'. This only removes the result from the screen. Your note stays saved in Saved Notes.",
        },
        {
          id: "dismiss-error-message",
          question: "How do I dismiss an error message?",
          answer:
            "Click the X button on the red error alert. It only closes the message and does not clear your input or your saved notes.",
        },
        {
          id: "stop-generation-midway",
          question: "Can I stop a generation midway?",
          answer:
            "Yes. Click the Stop button while notes are being generated. In Short mode, the request is cancelled and nothing is saved. In Long mode, the parts that were already completed are kept as a partial note, and you can press Continue to process the rest. Once you stop, no further requests are sent.",
        },
        {
          id: "stop-saves-api-usage",
          question: "Does stopping save my API usage?",
          answer:
            "Yes. Once you stop, no further requests are sent for the remaining parts.",
        },
        {
          id: "slow-generation",
          question: "Why is generation sometimes slow?",
          answer:
            "Short videos are analyzed directly, and very long transcripts are processed in parts so nothing is skipped. Processing speed also depends on your chosen AI provider, model, and current network traffic.",
        },
        {
          id: "limit-reached",
          question: "What happens when my API key limit is reached?",
          answer:
            "Short pauses under a minute retry automatically with a countdown. If a longer rate limit or quota limit is reached, HinglishTube pauses immediately instead of wasting requests and shows a banner with the reset countdown (when provided by your AI provider) so you can Resume or Try again later.",
        },
        {
          id: "auto-resume-limit",
          question: "Can notes resume automatically after my limit resets?",
          answer:
            "Yes. Open the dropdown next to the Resume or Try again button and select 'Auto-resume after limit resets'. Keep the tab open and HinglishTube will continue automatically once the reset time arrives.",
        },
        {
          id: "paused-progress-saved",
          question: "Is my paused progress saved?",
          answer:
            "Yes. Completed parts in Long video mode stay saved in your browser's Saved Notes as a Partial note, and your paused resume state stays saved locally so you can continue even after reopening the page without re-processing finished parts.",
        },
        {
          id: "service-currently-busy",
          question: "Why do I sometimes see 'The AI service is currently busy'?",
          answer:
            "Sometimes the AI provider's servers receive a very high number of requests and temporarily cannot respond. This is not caused by your link, your transcript, or your API key. HinglishTube automatically retries a few times. If it still fails, please wait a few minutes and try again.",
        },
        {
          id: "temporary-error-what-to-do",
          question: "What should I do if I get a temporary error?",
          answer:
            "Wait a few minutes and press 'Try again'. If it keeps happening, try Long video mode with a pasted transcript, or try again later when the provider is less busy. In Long mode, parts that were already completed are kept, and you can press Continue to finish the rest.",
        },
        {
          id: "where-stored",
          question: "Where are my saved notes stored?",
          answer:
            "Only in your own browser on your device. They are not uploaded to any database, and they are deleted only when you delete them or clear your browser data. You can export a backup anytime using 'Download all notes' on the Saved Notes page.",
        },
        {
          id: "cross-device",
          question: "Why can't I open my saved notes on another device?",
          answer:
            "Because they are stored locally in your browser, they do not sync automatically between devices or browsers. However, you can export a backup with 'Download all notes' and restore it on another device using 'Import backup'.",
        },
        {
          id: "move-device",
          question: "Can I move my notes to another device?",
          answer:
            "Yes. Use 'Download all notes' to export a backup file, then use 'Import backup' on the other device.",
        },
        {
          id: "accuracy",
          question: "Are the notes always accurate?",
          answer:
            "No. AI-generated notes can contain mistakes or miss details, so please verify important information with the original video.",
        },
        {
          id: "is-free",
          question: "Is it free?",
          answer:
            "HinglishTube itself is free to use. You connect your own AI provider API key, so any free tier or usage charges depend on the provider you choose.",
        },
        {
          id: "store-submitted",
          question: "Do you store the videos or transcripts I submit?",
          answer:
            "Links and transcripts are sent to our server and then to the AI provider for your API key only to generate your notes. See the Privacy Policy for details.",
        },
        {
          id: "contact-feedback",
          question: "How can I contact you or give feedback?",
          answer: "Please reach out on social media via the social links in the footer.",
          hasFooterSocialLink: true,
        },
      ],
    },
  },
  hi: {
    nav: {
      summarize: "Notes Banayein",
      savedNotes: "Saved Notes",
      about: "About",
      faq: "FAQ",
      apiKeyBtn: "API key",
      apiKeyBtnAria: "API key settings",
      statusUsingKey: "Aapki API key ({provider})",
      toggleThemeLight: "Light mode lagayein",
      toggleThemeDark: "Dark mode lagayein",
    },
    apiKeyModal: {
      title: "Apni API key add karein",
      subtitle:
        "Apna AI provider chunein aur API key paste karein. Ye sirf aapke browser mein rehti hai aur save karne se pehle verify hoti hai.",
      closeAria: "API key dialog band karein",
      providerLabel: "AI Provider",
      longModeOnlyHint:
        "Ye provider Long video mode mein kaam karta hai (kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karein). Short video mode ke liye YouTube link aur sirf Google Gemini API key zaroori hai.",
      apiKeyLabel: "API key",
      showKeyAria: "Key dikhayein",
      hideKeyAria: "Key chhupayein",
      helperPrefix: "{provider} se apni key banayein ya copy karein:",
      getKeyLinkText: "API key lein",
      rememberLabel: "Is device par yaad rakhein",
      rememberSubtext:
        "Default mein tab band hote hi key hat jaati hai. Shared computer par isse on na karein.",
      verifyAndSaveBtn: "Verify aur save karein",
      verifyingBtn: "Verify ho raha hai...",
      removeKeyBtn: "Remove key",
      cancelBtn: "Band karein",
      emptyKeyError: "Pehle apni API key paste karein.",
      invalidKeyError:
        "Ye API key invalid ya unverified hai. Kripya key aur chuna hua provider check karein.",
      providerMismatchError:
        "Ye key {provider} ki nahi hai. Kripya ek valid {provider} API key paste karein, ya sahi provider chunein.",
      invalidKeyForProviderError:
        "Ye API key {provider} ke liye valid nahi hai. Kripya ek valid {provider} key paste karein.",
      quotaWarning: "Ye key valid hai lekin abhi ispar koi available quota nahi hai.",
      rateLimitError:
        "Bahut zyada verification attempts hue. Thodi der baad dobara try karein.",
      verifyRetryError: "Abhi key verify nahi ho payi. Kripya dobara try karein.",
      verifyNetworkError: "Key check karte samay network error aaya. Dobara try karein.",
      savedToast: "API key verify aur save ho gayi ({provider}).",
      quotaSavedToast: "API key save ho gayi (abhi quota available nahi hai).",
      removedToast: "API key is browser se hata di gayi.",
      activeKeyStatus: "Aapki API key ({provider})",
      storedSessionLabel: "Sirf is tab mein",
      storedLocalLabel: "Device par saved",
      expiredOrDeletedNotice:
        "Aapki pichhli save ki hui API key invalid, expire ya delete ho chuki hai. Kripya apne provider se ek nayi key banakar yahan paste karein, ya pehle se banayi hui koi valid key paste karein.",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Technical details chhupayein",
    },
    home: {
      heroTitle: "Kisi bhi video ya transcript ko crisp study notes mein badlein.",
      heroSubtitle:
        "Short video mein YouTube link daalein (sirf Google Gemini API key), ya Long video mode mein kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karke kisi bhi supported provider se Hinglish ya English mein notes banayein.",
      modeShort: "Short video",
      modeLong: "Long video",
      notesLanguageLabel: "Notes ki language:",
      notesLanguageHinglish: "Hinglish",
      notesLanguageEnglish: "English",
      urlLabel: "YouTube video link",
      urlPlaceholder: "https://www.youtube.com/watch?v=...",
      clearLink: "Link saaf karein",
      videoTitleLabel: "Video title",
      videoTitleOptional: "(optional)",
      videoTitlePlaceholder: "Jaise, CS50 Lecture 1 — C Programming",
      longVideoUrlLabel: "Video link (optional)",
      longVideoUrlHelper: "Apne notes se seedha video kholne ke liye YouTube link add karein.",
      longVideoUrlPlaceholder: "https://www.youtube.com/watch?v=...",
      transcriptLabel: "Koi bhi transcript yahan paste karein",
      transcriptHelper:
        "Kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karein (Google Gemini, OpenAI, Anthropic, OpenRouter aur Groq sabhi ke saath kaam karta hai). YouTube par '...more' -> 'Show transcript' se copy karke yahan paste karein.",
      notesExtensionPrompt:
        "Transcript nahi hai? Timestamped transcript paane ke liye Notes Chrome extension se apni class record karein.",
      notesExtensionLinkLabel: "Notes extension lein",
      transcriptPlaceholder:
        "Copy kiya hua transcript yahan paste karein (timestamps ke saath ya bina timestamps)...",
      getNotesBtn: "Get Notes",
      processingBtn: "Processing...",
      analyzingBtn: "Notes ban rahe hain...",
      stopBtn: "Stop",
      stopGenerationAria: "Generation rokein",
      generationStopped: "Generation rok di gayi.",
      rateLimitWaitProgress: "Rate limit pause — {time} mein apne-aap dobara try hoga...",
      retryingBusyProgress:
        "AI service abhi busy hai, dobara try ho raha hai ({attempt} of {max})...",
      partialBadge: "Partial",
      trySample: "Sample link try karein:",
      errorHeading: "Request process nahi ho payi",
      serviceBusyError:
        "AI service abhi busy hai. Ye temporary issue hai aur aapke link ya API key ki wajah se nahi hai. Kripya kuch minute baad dobara try karein.",
      tryAgainBtn: "Dobara try karein",
      dismissError: "Error band karein",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Technical details chhupayein",
      validationEmptyUrl: "Pehle ek valid YouTube video link paste karein.",
      validationTranscriptInShort:
        "Ye transcript lag raha hai, short video link nahi. Yahan YouTube video link paste karein, ya transcript paste karne ke liye Long video mode par switch karein.",
      validationInvalidYoutubeUrl:
        "Ye ek valid YouTube video link nahi hai. Kripya https://www.youtube.com/watch?v=... jaisa link paste karein.",
      validationUrlInLong:
        "Ye video link lag raha hai, transcript nahi. Yahan poora transcript text paste karein, ya link use karne ke liye Short video mode par switch karein.",
      validationShortTranscript:
        "Kam se kam 200 characters ka transcript paste karein taaki sahi notes ban sakein.",
      shortUnsupportedProvider:
        "Short video mode sirf Google Gemini API keys ke saath kaam karta hai (yahi ek supported provider hai jo link se seedha video analyze kar sakta hai). Kripya Google Gemini chunein, ya Long video mode mein koi bhi transcript paste karein.",
      openApiKeyBtn: "API key settings kholein",
      apiKeyRequiredToast: "Notes banane ke liye pehle apni API key add karein.",
      apiKeyRequiredInline:
        "Notes banane se pehle kripya apni API key add aur verify karein.",
      progressDefault: "Content analyze ho raha hai aur notes likhe ja rahe hain...",
      savedHeading: "Saved Notes",
      seeAll: "See all",
      clearAll: "Clear all",
      sectionsSuffix: "sections",
      modeShortBadge: "Short",
      modeLongBadge: "Long",
      hinglishBadge: "Hinglish",
      englishBadge: "English",
      savedToast: "Saved Notes mein save ho gaya",
      savedToastView: "View",
      confirmDeleteTitle: "Saved note delete karein?",
      confirmDeleteMessage:
        "Ye note aapke browser storage se hamesha ke liye hata diya jayega.",
      confirmClearTitle: "Saare saved notes clear karein?",
      confirmClearMessage:
        "Is browser mein save kiye gaye saare notes delete ho jayenge. Ye wapas nahi aa sakenge.",
      confirmCancel: "Cancel",
      confirmDeleteBtn: "Delete",
      confirmClearBtn: "Clear all",
      overviewHeading: "Quick revision ke liye structured notes",
      overviewSubheading:
        "Lectures, coding tutorials, podcasts, aur explainers ke liye perfect",
      card1Title: "Focused Summary & TLDR",
      card1Body:
        "Ek nazar mein poori video ka crux aur aapki chuni hui language mein crisp summary.",
      card2Title: "Timestamps ke Saath Important Notes",
      card2Body:
        "Clear headings, bullet points, aur timestamps taaki aap kisi bhi zaroori topic par turant pahunch sakein.",
      card3Title: "Browser mein Save & Easy Export",
      card3Body:
        "Aapke notes tab tak browser mein safe rehte hain jab tak aap khud delete na karein, aur ek click mein Markdown export hota hai.",
    },
    rateLimitBanner: {
      limitReachedHeading: "Limit poori ho gayi",
      pausedHeading: "Generation ruk gayi hai",
      reopenedTitle: "Apne ruke hue notes resume karein",
      nothingGeneratedMessage:
        "Limit reach ho gayi hai. Abhi notes aur summary generate nahi ho sakte. Kripya apni API key ki limit reset hone ke baad dobara try karein.",
      midwayMessage:
        "Limit reach ho gayi hai. Aapka kaam abhi paused hai. Complete ho chuke parts save ho gaye hain. Limit reset hone par wahin se aage badhne ke liye Resume par click karein.",
      resetsInLabel: "{time} mein reset hogi",
      resetReachedReady: "Reset time poora ho gaya — resume karne ke liye tayyar hai.",
      resetUnknownLabel: "Reset time maloom nahi hai, thodi der baad try karein.",
      autoUnknownRetryLine: "Agla auto retry {time} mein (attempt {count} / {max})",
      keepTabOpen: "Is tab ko khula rakhein",
      enterKeyNotice: "Apne ruke hue notes resume karne ke liye Settings mein apni API key daalein.",
      completedPartsLabel: "Complete hue: {x} / {y} parts save ho gaye.",
      addApiKeyBtn: "API key daalein",
      resumeBtn: "Resume",
      tryAgainBtn: "Try again",
      resumeOptionsAria: "Resume options",
      optionManual: "Resume manually",
      optionAuto: "Auto-resume after limit resets",
      cancelBtn: "Cancel",
      cancelAria: "Paused kaam hatayein",
    },
    notesCard: {
      copyAll: "Copy",
      copied: "Copied",
      downloadMd: "Download Markdown",
      watchOnYoutube: "Open video",
      tabAll: "All Sections",
      tabSummary: "Summary",
      tabNotes: "Important Notes",
      tabTakeaways: "Takeaways",
      transcriptSections: "transcript sections",
      topicSections: "topic sections",
      keyTakeawaysLabel: "key takeaways",
      summaryTitle: "Summary",
      summaryPending: "Saare transcript parts complete hone par overall summary dikhegi.",
      takeawaysTitle: "Key Takeaways",
      keyTermsTitle: "Key Terms Explained",
      importantNotesTitle: "Important Notes",
      retryBtn: "Retry",
      retryingBtn: "Retrying...",
      failedSegmentFallback: "Ye segment 3 attempts ke baad fail ho gaya.",
      partLabel: "Part",
      transcriptModeLabel: "Transcript mode",
      partsSingular: "part",
      partsPlural: "parts",
      notesTagHinglish: "Hinglish Notes",
      notesTagEnglish: "English Notes",
      clearResultBtn: "Clear result",
      clearResultHelper: "Aapka note Saved Notes mein safe rehta hai.",
      closeResultAria: "Result band karein",
      resultClearedToast: "Result screen se hata diya gaya. Aapka note Saved Notes mein safe hai.",
      stopBtn: "Stop",
      stopGenerationAria: "Generation rokein",
      partialStoppedBadge: "Partial: part {x} / {y} par roka gaya",
      continueBtn: "Continue",
      continueResumeFailedToast:
        "Is session mein transcript nahi mila. Cached parts se resume karne ke liye Long video mode mein transcript dobara paste karein.",
      technicalDetailsShow: "Technical details",
      technicalDetailsHide: "Technical details chhupayein",
    },
    exportMenu: {
      downloadButton: "Download",
      markdownOption: "Markdown (.md)",
      plainTextOption: "Plain text (.txt)",
      pdfOption: "PDF (.pdf)",
      copyClipboardOption: "Copy to clipboard",
      shareButton: "Share",
      copiedToast: "Clipboard par copy ho gaya",
      copyFailedToast: "Copy nahi ho paya",
    },
    savedPage: {
      title: "Saved Notes",
      subtitle:
        "Is device par browser mein save kiye gaye aapke saare notes (sabse naye sabse upar).",
      searchPlaceholder: "Title, channel, ya summary se notes search karein...",
      filterAll: "All",
      filterShort: "Short",
      filterLong: "Long",
      modeShortBadge: "Short",
      modeLongBadge: "Long",
      partialBadge: "Partial",
      downloadAllNotes: "Saare notes download karein",
      importBackup: "Backup import karein",
      importInvalidError:
        "Ye backup file read nahi ho payi. Kripya valid HinglishTube JSON backup chunein.",
      importAllDuplicates: "Is backup ke saare notes pehle se saved hain.",
      importAddedPrefix: "Import ho gaye:",
      importAddedNotesWord: "note(s)",
      importSkippedSuffix: "pehle se saved skip hue",
      clearAll: "Clear all",
      emptyTitle: "Abhi koi saved note nahi hai",
      emptyBody:
        "Home page par Short YouTube video link (Google Gemini) ya Long video mode mein kisi bhi pasted transcript se notes banayein — wo yahan save ho jayenge.",
      emptyCta: "Pehla note banayein",
      noMatchesTitle: "Koi matching note nahi mila",
      noMatchesBody: "Koi aur keyword try karein ya search box clear karein.",
      noFilterMatchesTitle: "Is filter mein abhi koi note nahi hai",
      noFilterMatchesBody:
        "Is category mein koi saved note nahi hai. All par wapas jayein ya naya note banayein.",
      showAllNotesBtn: "Saare notes dikhayein",
      sectionsCount: "sections",
      openNote: "Note kholein",
      deleteAriaPrefix: "Delete karein:",
    },
    detailPage: {
      backToSaved: "Saved Notes par wapas jayein",
      notFoundTitle: "Saved note nahi mila",
      notFoundBody:
        "Ho sakta hai ye note aapke browser storage se delete ho gaya ho ya link galat ho.",
      goHome: "Home par jayein",
      goSaved: "Saved Notes dekhein",
      partialStoppedBadge: "Partial: part {x} / {y} par roka gaya",
      continueBtn: "Continue",
    },
    notFound: {
      title: "Page nahi mila",
      subtitle: "Aap jo page dhoondh rahe hain wo maujood nahi hai ya hata diya gaya hai.",
      backHomeBtn: "Home par wapas jayein",
    },
    footer: {
      brandDescription:
        "HinglishTube, Siddharth Productions ka ek product hai. YouTube videos aur transcripts ko Hinglish ya English mein saaf, timestamped study notes banayein.",
      productCol: "Product",
      legalCol: "Legal",
      connectCol: "Connect",
      websiteLink: "Website",
      notesExtensionLink: "Notes Extension",
      termsLink: "Terms & Conditions",
      privacyLink: "Privacy Policy",
      copyright: "© 2026 Siddharth Productions. All rights reserved.",
      studioCredit: "A Siddharth Production",
      feedbackNote: "Connect karna ya feedback share karna ho toh social media par message karein.",
    },
    about: {
      pageTitle: "HinglishTube ke Baare Mein",
      pageSubtitle:
        "Ek tez aur clean study companion jo YouTube videos aur kisi bhi transcript ko structured Hinglish ya English notes mein badalta hai.",
      whatTitle: "HinglishTube kya hai",
      whatBody:
        "HinglishTube ek web app hai jo students, developers, aur learners ke liye banaya gaya hai taaki wo YouTube videos, lectures, class recordings, meetings, podcasts aur talks ko crisp study notes mein badal sakein. Lambe recordings ko baar-baar scrub karne ke bajay aapko TLDR, summary, timestamped topic notes, key takeaways, aur key terms milte hain — Roman Hinglish ya saaf English mein.",
      whyTitle: "Ye kyun banaya gaya",
      whyBody:
        "Hum mein se zyada log concepts tab sabse jaldi samajhte hain jab notes usi bhasha mein hon jisme hum sochte aur revise karte hain — English technical words ke saath natural conversational Hindi (Hinglish), ya crisp English. Ek 2 ghante ka lecture dekhna aasan hai, par bina notes ke revise karna mushkil. HinglishTube us problem ko solve karta hai.",
      howTitle: "Ye kaise kaam karta hai",
      howSteps: [
        {
          title: "1. Short ya Long video chunein",
          body: "YouTube link ko seedha analyze karne ke liye Short video chunein (sirf Google Gemini API key), ya kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karke kisi bhi supported provider ke saath Long video mode switch karein.",
        },
        {
          title: "2. YouTube link ya koi bhi transcript paste karein",
          body: "Short mode mein public YouTube link paste karein. Long mode mein kisi bhi source ka transcript paste karein — YouTube ('Show transcript'), lecture, class recording, meeting, ya podcast. Hamara parser hidden formatting hata kar timestamps saaf kar deta hai.",
        },
        {
          title: "3. Aapka AI provider notes banata hai",
          body: "Hamara backend aapki API key ke saath Short mode mein Google Gemini se YouTube link ya Long mode mein kisi bhi supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) se chunked transcript analyze karta hai aur summary, timestamped notes, takeaways, aur key terms Hinglish ya English mein generate karta hai.",
        },
        {
          title: "4. Padhein, copy karein, download karein ya save rakhein",
          body: "Saaf two-column layout mein notes padhein, ek click mein Copy ya Markdown (.md) download karein, aur Saved Notes mein kabhi bhi wapas kholein.",
        },
      ],
      modesTitle: "Short vs Long video mode",
      modesShortTitle: "Short video mode",
      modesShortBody:
        "Ismein public YouTube link lagta hai aur ye sirf Google Gemini API keys ke saath kaam karta hai — Google Gemini hi ekmatra supported provider hai jo link se seedha video analyze kar sakta hai. Chhote explainers, coding overviews, aur short talks ke liye best.",
      modesLongTitle: "Long video mode",
      modesLongBody:
        "Har supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) ke saath kaam karta hai aur sirf YouTube tak seemit nahi hai. Kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karein — ye har ~8,000 words ke chunk ko live streaming aur cache ke saath process karta hai. Chahein toh Open video link aur clickable timestamps ke liye optional YouTube link bhi add kar sakte hain.",
      notesExtTitle: "Transcript nahi hai? Notes extension use karein",
      notesExtBody:
        "Notes ek free Chrome extension hai (sirf desktop Chrome ke liye) jo online class tab ki audio background mein record karta hai aur poora timestamped transcript banata hai. Ye un LMS aur class recordings ke liye bana hai jo transcript nahi dete. Ye aapki apni Google Gemini API key ke saath kaam karta hai, aur audio seedha aapke browser se Google ko jaata hai — hamare server ke through nahi. Recording khatam hone par transcript copy karein aur notes paane ke liye yahan Long video mode mein paste karein.",
      notesExtNote:
        "Live streams supported nahi hain, aur DRM use karne wale kuch course platforms audio capture block kar sakte hain. Iska use sirf usi content ke liye karein jise access karne ka adhikar aapko hai, sirf personal study ke liye.",
      notesExtCta: "Notes extension lein",
      featuresTitle: "Mukhya Features",
      featuresList: [
        "Dual mode: Short mode mein direct YouTube link (sirf Google Gemini) aur Long mode mein kisi bhi video, lecture, class recording, meeting ya podcast ke pasted transcript ki chunking (sabhi 5 supported providers).",
        "Notes ki language (Roman Hinglish ya English) aur website ki language (EN / HI) alag-alag choose karne ki suvidha.",
        "Smart transcript cleaner jo YouTube ke glued labels ('44 seconds', '1 minute, 9 seconds') aur noise tags hata kar real timestamps rakhta hai.",
        "Live SSE streaming, sequential processing, rate-limit fallback, aur failed chunks ke liye single-click Retry.",
        "Browser localStorage mein Saved Notes, per-chunk cache, aur Markdown (.md) export.",
        "Full-width responsive design light aur dark mode support ke saath.",
      ],
      tipsTitle: "Behtar results ke liye tips",
      tipsList: [
        "Long video mode mein optional Video title bhar dein taaki aapka saved note turant pehchan mein aaye.",
        "Kisi bhi source ka transcript paste karein — lectures, class recordings, meetings, podcasts, ya YouTube ka 'Show transcript' panel — timestamps manually saaf karne ki zaroorat nahi.",
        "Complex English lectures ko aasani se samajhne ke liye Notes language ko Hinglish par rakhein.",
        "Revision ke liye Markdown download karke Notion ya Obsidian mein save kar sakte hain.",
      ],
      limitsTitle: "Limitations",
      limitsList: [
        "AI se bane notes mein galtiyan ya chhoti details miss ho sakti hain — zaroori facts, code ya formulas ko original video se zaroor verify karein.",
        "Short video mode mein sirf public YouTube videos aur Google Gemini API key kaam karti hain (private ya restricted videos access nahi hotin). Long video mode sabhi supported providers ke saath koi bhi transcript accept karta hai.",
        "Notes ki quality video ki audio clarity ya transcript ki accuracy par depend karti hai.",
      ],
      creatorTitle: "Creator ke baare mein",
      creatorBody:
        "HinglishTube ko Siddharth Sharma dwara Siddharth Productions ke tehat banaya aur maintain kiya jaata hai.",
      connectTitle: "Connect",
      connectBody:
        "Kisi bhi sawaal, feedback, ya collaboration ke liye social media par zaroor connect karein.",
    },
    terms: {
      pageTitle: "Terms & Conditions",
      lastUpdated: "Last updated: December 2026",
      tocTitle: "Is page par",
      sections: [
        {
          id: "acceptance",
          title: "1. Terms ki Sweekriti",
          paragraphs: [
            "HinglishTube ko Siddharth Productions (HinglishTube ke operator) dwara operate kiya jaata hai. HinglishTube use karke aap in Terms & Conditions se sehmat hote hain. Agar aap in sharton se sehmat nahi hain, toh kripya is service ka upyog na karein.",
          ],
        },
        {
          id: "service",
          title: "2. Service ka Vivaran",
          paragraphs: [
            "HinglishTube ek web tool hai jise Siddharth Productions (HinglishTube ke operator) operate karte hain, aur jo aapki apni API key se summaries, timestamped notes, takeaways, aur key terms generate karta hai. Short video mode public YouTube video links accept karta hai aur sirf Google Gemini API keys ke saath kaam karta hai (yahi ek supported provider hai jo link se seedha video analyze kar sakta hai). Long video mode sirf YouTube tak seemit nahi hai: ye kisi bhi user-provided transcript (jaise kisi bhi video, lecture, class recording, meeting ya podcast) ko accept karta hai aur har supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, aur Groq) ke saath kaam karta hai.",
          ],
        },
        {
          id: "acceptable-use",
          title: "3. Sahi Upyog (Acceptable Use)",
          paragraphs: [
            "Aap HinglishTube ka upyog sirf personal, educational, aur legal purposes ke liye kar sakte hain. Service ka galat istemal karna, rate limits bypass karne ki koshish karna, backend par load daalna, ya kisi gair-kanooni kaam ke liye use karna mana hai. Record ya transcribe kiye gaye course material ko share ya resell na karein.",
          ],
        },
        {
          id: "copyright",
          title: "4. Content aur Copyright",
          paragraphs: [
            "Aap jo bhi YouTube links ya transcripts submit karte hain, unhe process karne ka adhikar rakhne ki poori zimmedari aapki hai.",
            "Saari videos, audio, aur transcripts unke original creators aur copyright owners ke hain. Siddharth Productions (HinglishTube ke operator) kisi third-party video par malikana haq nahi jatata, aur ye app YouTube ya kisi bhi AI provider se affiliated ya endorsed nahi hai.",
          ],
        },
        {
          id: "ai-disclaimer",
          title: "5. AI Content Disclaimer",
          paragraphs: [
            "Saare notes aur summaries AI models dwara generate kiye jaate hain aur 'as is' provide kiye jaate hain. Inmein galtiyan ya adhoori jankari ho sakti hai. Zaroori academic, technical, legal, ya medical jankari hamesha original source se verify karein.",
          ],
        },
        {
          id: "availability",
          title: "6. Service Availability aur No Warranty",
          paragraphs: [
            "Ye service bina kisi express ya implied warranty ke 'as is' aur 'as available' base par di jaati hai. Siddharth Productions (HinglishTube ke operator) bina kisi prior notice ke features badal sakte hain, limit kar sakte hain, ya service band kar sakte hain.",
          ],
        },
        {
          id: "liability",
          title: "7. Limitation of Liability",
          paragraphs: [
            "Applicable law ki maximum seema ke andar, Siddharth Productions (HinglishTube ke operator) is service ke upyog ya generated notes par bharosa karne se hone wale kisi bhi nuksan ke liye zimmedar nahi honge.",
          ],
        },
        {
          id: "third-party",
          title: "8. Third-Party Services aur Aapki API Key",
          paragraphs: [
            "HinglishTube notes banane ke liye us AI provider ki API use karta hai jiski key aap daalte hain, aur video references ke liye YouTube ka upyog karta hai. Apni API key ko surakshit rakhne, uski usage, quota, aur kisi bhi billing ya charges ki poori zimmedari aapki hai.",
            "YouTube links aur AI provider APIs par unki apni terms of service aur policies laagu hoti hain.",
            "Notes Chrome extension, Siddharth Productions ka ek alag companion tool hai jiski apni privacy practices hain. Aap iska upyog sirf usi content ke liye kar sakte hain jise access karne ka adhikar aapko hai aur aapko apne course platform ke terms follow karne honge.",
          ],
        },
        {
          id: "changes",
          title: "9. Terms mein Badlav",
          paragraphs: [
            "Siddharth Productions (HinglishTube ke operator) samay-samay par in Terms ko update kar sakte hain aur upar di gayi 'Last updated' date badal di jayegi. Badlav ke baad service use karna naye terms ki sweekriti maana jayega.",
          ],
        },
        {
          id: "contact",
          title: "10. Sampark",
          paragraphs: [
            "In Terms ke baare mein kisi bhi sawaal ke liye Siddharth Productions (HinglishTube ke operator) se footer ya About page par diye gaye social media links ke zariye sampark karein.",
          ],
        },
      ],
    },
    privacy: {
      pageTitle: "Privacy Policy",
      lastUpdated: "Last updated: December 2026",
      tocTitle: "Is page par",
      sections: [
        {
          id: "overview",
          title: "1. Overview aur No User Accounts",
          paragraphs: [
            "HinglishTube ko Siddharth Productions (HinglishTube ke operator) dwara operate kiya jaata hai. Ismein koi sign-up, login, ya user account nahi hota, aur hum aapka naam, email, ya password nahi maangte aur na hi store karte hain.",
          ],
        },
        {
          id: "data-processed",
          title: "2. Aapka Submit Kiya Hua Data",
          paragraphs: [
            "Jab aap Short video mode mein YouTube link (sirf aapki Google Gemini API key se process hota hai) ya Long video mode mein koi bhi transcript text — video, lecture, class recording, meeting ya podcast ka — aur optional title (Google Gemini, OpenAI, Anthropic, OpenRouter ya Groq se process hota hai) submit karte hain, toh wo data hamare server ke through aapki API key wale AI provider ko sirf aapke notes generate karne ke liye bheja jaata hai. Long mode mein optional YouTube link sirf aapke note mein save hota hai aur AI provider ko kabhi nahi bheja jaata.",
            "Siddharth Productions (HinglishTube ke operator) aapke submitted links, transcripts, ya generated notes ko apni kisi database mein store nahi karte.",
          ],
        },
        {
          id: "local-storage",
          title: "3. Browser Storage (Aapke Device Par)",
          paragraphs: [
            "Aapke Saved Notes, cached transcript chunks, website language preference (EN / HI), aur light/dark theme choice sirf aapke apne browser ki storage mein aapke device par save hote hain.",
            "Ye data Siddharth Productions (HinglishTube ke operator) ke kisi server database par upload nahi hota. Aap app ke andar se kisi bhi note ko kabhi bhi delete kar sakte hain ya apne browser ka site data clear karke sab hata sakte hain.",
          ],
        },
        {
          id: "api-key",
          title: "4. Aapki API Key Kaise Handle Hoti Hai",
          paragraphs: [
            "Aapki API key sirf aapke browser mein store hoti hai: default mein sessionStorage mein (jo tab band hote hi clear ho jaati hai), ya agar aap 'Remember on this device' chunte hain toh localStorage mein. Shared ya public computers par 'Remember on this device' use na karein.",
            "Key har request mein sirf HTTP headers ke through hamare server ko bheji jaati hai taaki aapke AI provider ko call ki ja sake. Ye server par store ya log nahi hoti, saved notes ya backups mein nahi rehti, aur aap kabhi bhi 'Remove key' se isse hata sakte hain.",
          ],
        },
        {
          id: "no-selling-ads",
          title: "5. No Data Selling ya Ads",
          paragraphs: [
            "Siddharth Productions (HinglishTube ke operator) aapka data kisi ko bechte ya share nahi karte, aur is app mein koi third-party advertising nahi hai.",
          ],
        },
        {
          id: "logs",
          title: "6. Hosting aur Technical Logs",
          paragraphs: [
            "Normal web applications ki tarah, hamara hosting provider aur server runtime reliability aur abuse prevention ke liye standard technical logs (jaise request time, HTTP status, ya redacted diagnostics) record kar sakta hai.",
            "Hum visits, countries aur devices count karne ke liye privacy-friendly analytics use karte hain. Ye tracking ke liye cookies use nahi karta aur aapke links, transcripts, notes ya API keys collect nahi karta.",
          ],
        },
        {
          id: "provider-privacy",
          title: "7. AI Provider Processing",
          paragraphs: [
            "Notes generate karne ke liye aapke chune hue AI provider ko bheja gaya content (Short mode mein Google Gemini ko YouTube link, ya Long mode mein kisi bhi supported provider ko pasted transcript text) us provider ki apni Privacy Policy aur API terms ke anusaar process hota hai.",
          ],
        },
        {
          id: "notes-extension",
          title: "8. Notes Extension",
          paragraphs: [
            "Notes extension: ye ek alag tool hai. Ye aapki API key aur transcripts ko aapke browser mein store karta hai aur aapki apni key se audio seedha aapke browser se Google ko bhejta hai. Ye hamare servers par audio nahi bhejta. HinglishTube ko transcript sirf tab milta hai jab aap use yahan paste karte hain.",
          ],
        },
        {
          id: "children",
          title: "9. Bachon ki Privacy",
          paragraphs: [
            "Ye service 13 saal se kam umar ke bachon ke liye nahi hai aur Siddharth Productions (HinglishTube ke operator) jaan-boojh kar unse koi personal data collect nahi karte.",
          ],
        },
        {
          id: "contact",
          title: "10. Contact aur Policy Updates",
          paragraphs: [
            "App mein badlav ke saath Siddharth Productions (HinglishTube ke operator) is Privacy Policy ko update kar sakte hain aur 'Last updated' date update ki jayegi. Kisi bhi feedback ya privacy sawaal ke liye footer ya About page ke social links par message karein.",
          ],
        },
      ],
    },
    faq: {
      badgeLabel: "FAQ",
      pageTitle: "Aksar Puche Jaane Wale Sawaal (FAQ)",
      pageSubtitle:
        "HinglishTube kaise kaam karta hai, video modes, transcripts, saved notes, aur privacy ke baare mein zaroori jawaab.",
      socialLinkLabel: "Footer mein social media links dekhein",
      stillQuestionsTitle: "Abhi bhi kuch sawaal hain?",
      stillQuestionsBody:
        "Aapka jawaab nahi mila? Social media par mujhe message karein.",
      items: [
        {
          id: "what-is-hinglishtube",
          question: "HinglishTube kya hai?",
          answer:
            "Ek tool jo AI ki madad se YouTube links (Short mode, sirf Google Gemini) ya kisi bhi video, lecture, class recording, meeting ya podcast ke pasted transcript (Long mode, sabhi supported providers) ko summary, timestamped notes, key takeaways, aur key terms mein badal deta hai.",
        },
        {
          id: "need-api-key",
          question: "Kya mujhe apni API key chahiye hogi?",
          answer:
            "Haan. HinglishTube use karne ke liye aap kisi AI provider ki apni API key add karte hain. Aap apni key ka free quota ya paid plan use karte hain, aur aapki usage se doosre logon par koi asar nahi padta.",
        },
        {
          id: "supported-providers",
          question: "Kaun-kaun se providers supported hain?",
          answer:
            "Google Gemini, OpenAI, Anthropic, OpenRouter aur Groq. Short video mode sirf Google Gemini API keys ke saath kaam karta hai. Long video mode har supported provider ke saath kaam karta hai.",
        },
        {
          id: "any-provider-key",
          question: "Kya main kisi bhi provider ki key use kar sakta hoon?",
          answer:
            "Aap kisi bhi supported provider ki key use kar sakte hain, lekin wo aapke chune hue provider se match karni chahiye. Jaise, Google Gemini ki key sirf tab kaam karegi jab Google Gemini chuna gaya ho. Agar key kisi aur provider ki hogi, toh aapko aapke chune hue provider ke naam ke saath error dikhega.",
        },
        {
          id: "key-wrong-provider",
          question: "Ye kyun dikha raha hai ki meri key chune hue provider ki nahi hai?",
          answer:
            "Har provider apni API key ek alag format mein deta hai. Jis provider ne aapki key jaari ki hai use dropdown mein chunein, key dobara paste karein, aur verify karein.",
        },
        {
          id: "short-mode-api-key",
          question: "Short video mode ke liye kaun si API key chahiye?",
          answer:
            "Short video mode ke liye Google Gemini API key chahiye, kyunki yahi link se seedha YouTube video ko analyze karta hai.",
        },
        {
          id: "short-mode-unsupported-key",
          question: "Meri key ke saath Short video mode kyun kaam nahi kar raha?",
          answer:
            "Short video mode sirf Google Gemini API keys ke saath kaam karta hai, kyunki yahi ek supported provider hai jo link se seedha video analyze kar sakta hai. Agar aap OpenAI, Anthropic, OpenRouter ya Groq use kar rahe hain, toh Long video mode mein koi bhi transcript paste karein.",
        },
        {
          id: "is-api-key-safe",
          question: "Kya meri API key safe hai?",
          answer:
            "Aapki key sirf aapke browser mein store hoti hai. Ye hamare server par sirf aapki request chalane ke liye bheji jaati hai aur store ya log nahi hoti. Kabhi bhi Remove key use karein, aur shared computers par key save na karein.",
        },
        {
          id: "invalid-api-key",
          question: "Agar meri key invalid ho toh kya hoga?",
          answer:
            "Save ya generate karte samay aapko ek error dikhega. Key aur chuna hua provider check karein, aur verify karein ki usmein available quota ho.",
        },
        {
          id: "deleted-or-expired-key",
          question: "Agar maine apni API key delete kar di ya wo expire ho gayi toh kya hoga?",
          answer:
            "Agar aapne pehle jo key save ki thi wo delete, revoke ya expire ho gayi hai, toh HinglishTube nayi key maangne ka message dikhata hai. Apne provider se ek nayi key banakar API key dialog mein paste karein, ya pehle se banayi hui koi valid key paste karein. Aapke saved notes par iska koi asar nahi padta.",
        },
        {
          id: "lose-notes-if-key-stops",
          question: "Agar meri API key kaam karna band kar de toh kya mere notes kho jayenge?",
          answer:
            "Nahi. Saved notes aapke browser mein store hote hain aur aapki API key par depend nahi karte. Long mode mein jitne parts complete ho chuke hain wo safe rehte hain aur ek valid key add karne ke baad aap wahin se Continue kar sakte hain.",
        },
        {
          id: "short-vs-long",
          question: "Short aur Long video mode mein kya farq hai?",
          answer:
            "Short mode mein YouTube link lagta hai aur ye seedha video analyze karne ke liye sirf Google Gemini API keys ke saath kaam karta hai. Long mode har supported provider (Google Gemini, OpenAI, Anthropic, OpenRouter, Groq) ke saath kaam karta hai aur sirf YouTube tak seemit nahi hai — kisi bhi video, lecture, class recording, meeting ya podcast ka transcript paste karein aur notes paayein.",
        },
        {
          id: "long-mode-non-youtube",
          question: "Kya main Long video mode un videos ke liye use kar sakta hoon jo YouTube par nahi hain?",
          answer:
            "Haan. Kisi bhi video, lecture, class recording ya meeting ka transcript paste karein, aur koi bhi supported provider chunein.",
        },
        {
          id: "how-to-get-transcript",
          question: "Main kisi video ka transcript kaise nikaalun?",
          answer:
            "Aap kisi bhi source se transcript paste kar sakte hain — lecture, class recording, meeting, podcast, ya video. YouTube videos ke liye video kholein, description ke neeche '...more' par click karein, 'Show transcript' chunein, poora text select karke copy karein aur Long video box mein paste kar dein.",
        },
        {
          id: "class-video-no-transcript",
          question: "Agar meri class video ka transcript nahi hai toh kya karein?",
          answer:
            "Notes Chrome extension use karein. Ye class ki audio record karta hai aur ek timestamped transcript banata hai, jise aap Long video mode mein paste kar sakte hain.",
        },
        {
          id: "notes-extension-mobile",
          question: "Kya Notes extension mobile par kaam karta hai?",
          answer: "Nahi. Ye sirf desktop Chrome par kaam karta hai.",
        },
        {
          id: "mode-mismatch",
          question:
            "Agar main Short video mode mein transcript paste kar doon, ya Long video mode mein link daal doon toh kya hoga?",
          answer:
            "App ek error dikhakar sahi mode par switch karne ko kahegi. Short mode sirf YouTube links accept karta hai (sirf Google Gemini API key), aur Long mode koi bhi pasted transcript accept karta hai (sabhi supported providers ke saath).",
        },
        {
          id: "long-mode-video-link",
          question: "Kya main Long mode mein video link add kar sakta hoon?",
          answer:
            "Haan. Optional field mein YouTube link paste karein aur aapke notes mein Open video link aur clickable timestamps milenge.",
        },
        {
          id: "separate-short-long",
          question: "Kya mere Short aur Long video notes alag-alag rakhe jaate hain?",
          answer:
            "Haan. Har result aur saved note par Short ya Long tag hota hai, aur Saved Notes page par aap All, Short, ya Long ke hisaab se filter kar sakte hain.",
        },
        {
          id: "english-notes",
          question: "Kya main Hinglish ke bajay English mein notes le sakta hoon?",
          answer:
            "Haan. Input ke paas diye gaye 'Notes language' selector ka use karein. Default language Hinglish hai.",
        },
        {
          id: "other-languages",
          question: "Kya ye doosri bhashaon ke videos par bhi kaam karta hai?",
          answer:
            "Haan. Video ya transcript kisi bhi bhasha mein ho sakta hai, aur notes aapki chuni hui notes language mein likhe jaate hain.",
        },
        {
          id: "save-or-share",
          question: "Main apne notes kaise save ya share kar sakta hoon?",
          answer:
            "Kisi bhi saved note ko kholein aur Markdown, TXT, ya PDF mein save karne ke liye Download use karein, ya bhejne ke liye Share dabayein. Saved Notes page se saare notes ka backup bhi le sakte hain.",
        },
        {
          id: "clear-input-keeps-notes",
          question:
            "Agar main link ya transcript box saaf kar doon, toh kya mere notes gayab ho jayenge?",
          answer:
            "Nahi. Input box saaf karne se screen par dikh raha result nahi hat-ta. Har poora hua note apne-aap Saved Notes mein bhi save ho jaata hai, jahan se aap use kabhi bhi khol, download ya delete kar sakte hain.",
        },
        {
          id: "auto-save-notes",
          question: "Kya mere notes apne-aap save hote hain?",
          answer:
            "Haan. Jab bhi koi summary generate hoti hai, wo aapke browser mein apne-aap save ho jaati hai. Ye tab tak rehti hai jab tak aap ise delete na karein ya browser data clear na karein.",
        },
        {
          id: "clear-result-screen",
          question: "Main screen se result kaise hataun?",
          answer:
            "Result card par diye gaye 'Clear result' button ka use karein. Ye sirf screen ko saaf karta hai. Aapka saved note Saved Notes mein safe rehta hai.",
        },
        {
          id: "close-generated-result",
          question: "Generated result ko kaise band karein?",
          answer:
            "Result card ke top-right corner par diye gaye X button par click karein, ya 'Clear result' ka use karein. Ye sirf screen se result ko hatata hai. Aapka note Saved Notes mein save rehta hai.",
        },
        {
          id: "dismiss-error-message",
          question: "Error message ko kaise band karein?",
          answer:
            "Laal error alert par diye gaye X button par click karein. Ye sirf error message ko band karta hai aur aapka input ya saved notes clear nahi karta.",
        },
        {
          id: "stop-generation-midway",
          question: "Kya main notes bante samay generation ko beech mein rok sakta hoon?",
          answer:
            "Haan. Notes generate hote samay Stop button par click karein. Short mode mein request cancel ho jaati hai aur kuch save nahi hota. Long mode mein jitne parts pehle hi complete ho chuke hain wo partial note ke roop mein save rehte hain, aur baaki parts process karne ke liye aap Continue daba sakte hain. Stop karne ke baad koi aur request nahi bheji jaati.",
        },
        {
          id: "stop-saves-api-usage",
          question: "Kya generation rokne se meri API usage bachti hai?",
          answer:
            "Haan. Jaise hi aap Stop karte hain, baaki parts ke liye koi aur request nahi bheji jaati.",
        },
        {
          id: "slow-generation",
          question: "Notes banne mein kabhi-kabhi zyada time kyun lagta hai?",
          answer:
            "Short videos ko seedha analyze kiya jaata hai, aur bahut lambe transcripts ko hisson (parts) mein process kiya jaata hai taaki kuch chhoote nahi. Speed aapke chune hue AI provider, model, aur us samay ke network traffic par bhi depend karti hai.",
        },
        {
          id: "limit-reached",
          question: "Agar meri API key ki limit poori ho jaaye toh kya hota hai?",
          answer:
            "Ek minute se kam ki chhoti limit par app countdown dikhakar apne-aap dobara try karta hai. Agar lambi rate limit ya quota limit aaye, toh HinglishTube fauran ruk jaata hai taaki requests waste na hon aur reset countdown (jab provider deta hai) ke saath banner dikhata hai, jisse aap baad mein Resume ya Try again kar sakte hain.",
        },
        {
          id: "auto-resume-limit",
          question: "Kya limit reset hone ke baad notes apne-aap resume ho sakte hain?",
          answer:
            "Haan. Resume ya Try again button ke paas wale dropdown arrow par click karke 'Auto-resume after limit resets' chunein. Tab ko khula rakhein aur reset time aate hi HinglishTube apne-aap aage process shuru kar dega.",
        },
        {
          id: "paused-progress-saved",
          question: "Kya meri ruki hui (paused) progress save rehti hai?",
          answer:
            "Haan. Long video mode mein jo parts complete ho chuke hain wo aapke browser ke Saved Notes mein Partial note ke roop mein save rehte hain, aur paused state bhi locally save rehti hai taaki page dobara kholne par bhi aap bina poore parts dobara banaye wahin se aage badh sakein.",
        },
        {
          id: "service-currently-busy",
          question: "Mujhe kabhi-kabhi 'AI service abhi busy hai' ya 'The AI service is currently busy' kyun dikhta hai?",
          answer:
            "Kabhi-kabhi AI provider ke servers par ek saath bahut zyada requests aa jaati hain aur wo temporarily respond nahi kar paate. Ye aapke link, transcript, ya API key ki wajah se nahi hota. HinglishTube apne-aap kuch baar dobara try karta hai. Agar phir bhi fail ho, toh kripya kuch minute wait karein aur dobara try karein.",
        },
        {
          id: "temporary-error-what-to-do",
          question: "Agar mujhe koi temporary error aaye toh mujhe kya karna chahiye?",
          answer:
            "Kuch minute wait karein aur 'Try again' (Dobara try karein) par click karein. Agar ye baar-baar ho raha hai, toh transcript paste karke Long video mode try karein, ya thodi der baad jab provider par load kam ho tab dobara try karein. Long mode mein jo parts pehle hi complete ho chuke hain wo save rehte hain, aur baaki hisson ko poora karne ke liye aap Continue daba sakte hain.",
        },
        {
          id: "where-stored",
          question: "Mere saved notes kahan store hote hain?",
          answer:
            "Sirf aapke device par aapke apne browser mein. Wo kisi database par upload nahi hote, aur tabhi delete hote hain jab aap unhe delete karein ya browser data clear karein. Saved Notes page par 'Saare notes download karein' se aap kabhi bhi backup export kar sakte hain.",
        },
        {
          id: "cross-device",
          question: "Main apne saved notes doosre device par kyun nahi khol sakta?",
          answer:
            "Kyunki ye aapke browser mein locally store hote hain, isliye alag-alag devices ke beech apne-aap sync nahi hote. Lekin aap 'Download all notes' se backup export karke doosre device par 'Import backup' se restore kar sakte hain.",
        },
        {
          id: "move-device",
          question: "Kya main apne notes doosre device par move kar sakta hoon?",
          answer:
            "Haan. Backup file export karne ke liye 'Download all notes' use karein, phir doosre device par 'Import backup' dabayein.",
        },
        {
          id: "accuracy",
          question: "Kya notes hamesha 100% accurate hote hain?",
          answer:
            "Nahi. AI se bane notes mein galtiyan ho sakti hain ya kuch details miss ho sakti hain, isliye zaroori jankari ko original video se zaroor verify karein.",
        },
        {
          id: "is-free",
          question: "Kya ye free hai?",
          answer:
            "HinglishTube app khud free hai. Aap apni AI provider API key connect karte hain, isliye koi bhi free tier ya usage charges aapke chune hue provider par depend karte hain.",
        },
        {
          id: "store-submitted",
          question: "Kya aap mere submit kiye videos ya transcripts store karte hain?",
          answer:
            "Links aur transcripts sirf aapke notes generate karne ke liye hamare server aur phir aapki API key wale AI provider ko bheje jaate hain. Poori jankari ke liye Privacy Policy dekhein.",
        },
        {
          id: "contact-feedback",
          question: "Main aapse contact ya feedback kaise de sakta hoon?",
          answer: "Kripya footer mein diye gaye social media links ke zariye sampark karein.",
          hasFooterSocialLink: true,
        },
      ],
    },
  },
};

export const WEBSITE_URL = "https://siddharthproduction.vercel.app/";
export const NOTES_EXTENSION_URL = "https://notes-chrome-extension.vercel.app/";

export const SOCIAL_LINKS = [
  {
    id: "instagram",
    label: "Instagram",
    handle: "@thesiddharth.in",
    url: "https://www.instagram.com/thesiddharth.in/",
  },
  {
    id: "reddit",
    label: "Reddit",
    handle: "u/siddharthsharma01",
    url: "https://www.reddit.com/user/siddharthsharma01/",
  },
  {
    id: "threads",
    label: "Threads",
    handle: "@thesiddharth.in",
    url: "https://www.threads.com/@thesiddharth.in?hl=en",
  },
  {
    id: "x",
    label: "X (Twitter)",
    handle: "@siddharth_in",
    url: "https://x.com/siddharth_in",
  },
] as const;
