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
    statusOwner: string;
    ownerAccessOnAria: string;
    ownerAccessOffAria: string;
    ownerAvatarAria: string;
    ownerOnBadge: string;
    ownerOffBadge: string;
    logoutBtn: string;
    loggedOutToast: string;
    ownerAccessEnabledToast: string;
    ownerAccessDisabledToast: string;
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
    transcriptLabel: string;
    transcriptHelper: string;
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
    ownerAccessDisabledAlert: string;
    turnOnOwnerAccessBtn: string;
    ownerKeyInvalidAlert: string;
    goToProfileBtn: string;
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
  ownerPortal: {
    title: string;
    subtitle: string;
    loginTab: string;
    createTab: string;
    nameLabel: string;
    namePlaceholder: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    setupCodeLabel: string;
    setupCodePlaceholder: string;
    serverKeyDetectedLabel: string;
    serverKeyMissingNotice: string;
    geminiKeyLabel: string;
    geminiKeyPlaceholder: string;
    forgotPasswordLink: string;
    forgotSetupCodeLink: string;
    noOwnerForSetupResetMsg: string;
    loginBtn: string;
    loggingInBtn: string;
    createAccountBtn: string;
    creatingAccountBtn: string;
    resetTitle: string;
    resetStep1Subtitle: string;
    resetStep2Subtitle: string;
    resetStep3Title: string;
    resetStep3Subtitle: string;
    resetSetupTitle: string;
    resetSetupConfirmSubtitle: string;
    resetSetupStep2Subtitle: string;
    resetSetupStep3Title: string;
    resetSetupStep3Subtitle: string;
    identifierLabel: string;
    identifierPlaceholder: string;
    sendOtpBtn: string;
    sendingOtpBtn: string;
    otpSentToLabel: string;
    otpCodeLabel: string;
    otpCodePlaceholder: string;
    verifyOtpBtn: string;
    verifyingOtpBtn: string;
    resendOtpBtn: string;
    resendCountdownLabel: string;
    emailNotConfiguredMsg: string;
    newPasswordLabel: string;
    createNewPasswordBtn: string;
    creatingNewPasswordBtn: string;
    newSetupCodeLabel: string;
    newSetupCodePlaceholder: string;
    confirmSetupCodeLabel: string;
    confirmSetupCodePlaceholder: string;
    saveNewSetupCodeBtn: string;
    savingNewSetupCodeBtn: string;
    setupCodeMinError: string;
    setupCodeMismatchError: string;
    setupCodeResetSuccessMsg: string;
    backToLoginLink: string;
    backToCreateAccountLink: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    passwordMinError: string;
    passwordMismatchError: string;
    networkError: string;
    resetSuccessMsg: string;
    loggedInHeading: string;
    ownerAccessToggleLabel: string;
    goProfileBtn: string;
    goHomeBtn: string;
    logoutBtn: string;
    signedInToast: string;
    accountCreatedToast: string;
  };
  profile: {
    pageTitle: string;
    pageSubtitle: string;
    detailsHeading: string;
    nameLabel: string;
    usernameLabel: string;
    phoneLabel: string;
    saveDetailsBtn: string;
    savingDetailsBtn: string;
    detailsSavedToast: string;
    emailHeading: string;
    changeEmailBtn: string;
    currentEmailLabel: string;
    newEmailLabel: string;
    newEmailPlaceholder: string;
    currentPasswordLabel: string;
    sendEmailOtpBtn: string;
    sendingEmailOtpBtn: string;
    emailOtpSentLabel: string;
    emailOtpCodeLabel: string;
    verifyEmailOtpBtn: string;
    verifyingEmailOtpBtn: string;
    cancelEmailChangeBtn: string;
    resendOtpBtn: string;
    resendCountdownLabel: string;
    emailUpdatedToast: string;
    emailNotConfiguredMsg: string;
    passwordHeading: string;
    newPasswordLabel: string;
    confirmNewPasswordLabel: string;
    changePasswordBtn: string;
    changingPasswordBtn: string;
    passwordUpdatedToast: string;
    passwordMinError: string;
    passwordMismatchError: string;
    forgotPasswordLink: string;
    forgotPwConfirmPrompt: string;
    sendOtpBtn: string;
    sendingOtpBtn: string;
    otpSentToLabel: string;
    otpCodeLabel: string;
    otpCodePlaceholder: string;
    verifyOtpBtn: string;
    verifyingOtpBtn: string;
    createNewPasswordBtn: string;
    creatingNewPasswordBtn: string;
    cancelForgotBtn: string;
    resetPasswordSuccessToast: string;
    apiKeyHeading: string;
    serverKeyDetected: string;
    noKeyFound: string;
    apiKeyPrivacyNote: string;
    editApiKeyBtn: string;
    cancelEditKeyBtn: string;
    apiKeyInputLabel: string;
    apiKeyInputPlaceholder: string;
    saveApiKeyBtn: string;
    savingApiKeyBtn: string;
    apiKeyUpdatedToast: string;
    setupCodeHeading: string;
    setupCodeStatusOverride: string;
    setupCodeStatusEnv: string;
    setupCodeStatusMissing: string;
    setupCodePrivacyNote: string;
    newSetupCodeLabel: string;
    confirmSetupCodeLabel: string;
    setupCodePlaceholder: string;
    updateSetupCodeBtn: string;
    updatingSetupCodeBtn: string;
    setupCodeUpdatedToast: string;
    setupCodeMinError: string;
    setupCodeMismatchError: string;
    forgotSetupCodeLink: string;
    forgotSetupConfirmPrompt: string;
    setupCodeNewCardTitle: string;
    saveNewSetupCodeBtn: string;
    savingNewSetupCodeBtn: string;
    setupCodeResetSuccessToast: string;
    sessionsHeading: string;
    ownerAccessLabel: string;
    logoutBtn: string;
    logoutAllBtn: string;
    loggingOutAllBtn: string;
    loggedOutAllToast: string;
    dangerHeading: string;
    dangerDescription: string;
    deleteConfirmLabel: string;
    deleteConfirmPlaceholder: string;
    deleteAccountBtn: string;
    deletingAccountBtn: string;
    deleteConfirmMismatchError: string;
    accountDeletedToast: string;
    networkError: string;
    showPasswordAria: string;
    hidePasswordAria: string;
  };
  footer: {
    brandDescription: string;
    productCol: string;
    legalCol: string;
    connectCol: string;
    websiteLink: string;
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
      statusOwner: "Owner access",
      ownerAccessOnAria: "Turn off Owner access",
      ownerAccessOffAria: "Turn on Owner access",
      ownerAvatarAria: "Owner profile menu",
      ownerOnBadge: "ON",
      ownerOffBadge: "OFF",
      logoutBtn: "Log out",
      loggedOutToast: "Logged out.",
      ownerAccessEnabledToast: "Owner access turned on.",
      ownerAccessDisabledToast: "Owner access turned off.",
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
        "This provider works in Long video mode (pasted transcript). Short video links require Google Gemini.",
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
      heroTitle: "Turn any YouTube video into crisp study notes.",
      heroSubtitle:
        "Choose Short video for a direct YouTube link, or Long video to paste a full transcript and generate structured notes in Hinglish or English.",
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
      transcriptLabel: "Paste the video transcript here",
      transcriptHelper:
        "On YouTube, open the video, click '...more' -> 'Show transcript', select all, copy, and paste here.",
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
        "Short video mode with a link is not supported by this provider. Please use Long video mode and paste the transcript.",
      openApiKeyBtn: "Open API key settings",
      apiKeyRequiredToast: "Please add your API key to generate notes.",
      apiKeyRequiredInline:
        "Please add and verify your own API key before generating notes.",
      ownerAccessDisabledAlert:
        "You are the owner. Turn on Owner access to use the service.",
      turnOnOwnerAccessBtn: "Turn on Owner access",
      ownerKeyInvalidAlert:
        "Your API key is deleted or expired. Go to Profile and create or paste a new Gemini key.",
      goToProfileBtn: "Go to Profile",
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
      watchOnYoutube: "Watch on YouTube",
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
        "Generate notes from a short YouTube video or a pasted long-video transcript on the home page, and they will stay saved here.",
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
    ownerPortal: {
      title: "Owner Portal",
      subtitle: "Sign in to manage your session.",
      loginTab: "Login",
      createTab: "Create account",
      nameLabel: "Name",
      namePlaceholder: "Your full name",
      usernameLabel: "Username",
      usernamePlaceholder: "Enter username",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      phoneLabel: "Phone",
      phonePlaceholder: "+91 98765 43210",
      passwordLabel: "Password",
      passwordPlaceholder: "At least 10 characters",
      confirmPasswordLabel: "Confirm password",
      confirmPasswordPlaceholder: "Re-enter password",
      setupCodeLabel: "Setup code",
      setupCodePlaceholder: "Enter setup code",
      serverKeyDetectedLabel: "Server key detected",
      serverKeyMissingNotice:
        "No server Gemini API key found. Paste a valid Google Gemini API key to finish account setup.",
      geminiKeyLabel: "Google Gemini API key",
      geminiKeyPlaceholder: "AIza...",
      forgotPasswordLink: "Forgot password?",
      forgotSetupCodeLink: "Forgot setup code?",
      noOwnerForSetupResetMsg: "No owner account exists yet. Use your configured setup code.",
      loginBtn: "Log in",
      loggingInBtn: "Logging in...",
      createAccountBtn: "Create account",
      creatingAccountBtn: "Creating account...",
      resetTitle: "Reset password",
      resetStep1Subtitle:
        "Enter your username (or saved email) to receive a 6-digit verification code on your saved email.",
      resetStep2Subtitle:
        "Enter the 6-digit verification code sent to your saved email.",
      resetStep3Title: "Create new password",
      resetStep3Subtitle:
        "Choose a strong new password (minimum 10 characters). Older sessions will be signed out.",
      resetSetupTitle: "Reset setup code",
      resetSetupConfirmSubtitle:
        "Confirm to receive a 6-digit verification code on the saved owner email.",
      resetSetupStep2Subtitle:
        "Enter the 6-digit verification code sent to the saved owner email.",
      resetSetupStep3Title: "Set new setup code",
      resetSetupStep3Subtitle:
        "Enter and confirm a new setup code (minimum 6 characters).",
      identifierLabel: "Username or email",
      identifierPlaceholder: "Enter username or email",
      sendOtpBtn: "Send verification code",
      sendingOtpBtn: "Sending code...",
      otpSentToLabel: "Verification code sent to:",
      otpCodeLabel: "6-digit OTP code",
      otpCodePlaceholder: "123456",
      verifyOtpBtn: "Verify",
      verifyingOtpBtn: "Verifying...",
      resendOtpBtn: "Resend code",
      resendCountdownLabel: "Resend available in {seconds}s",
      emailNotConfiguredMsg: "Email service not configured",
      newPasswordLabel: "New password",
      createNewPasswordBtn: "Create new password",
      creatingNewPasswordBtn: "Updating password...",
      newSetupCodeLabel: "New setup code",
      newSetupCodePlaceholder: "At least 6 characters",
      confirmSetupCodeLabel: "Confirm setup code",
      confirmSetupCodePlaceholder: "Re-enter setup code",
      saveNewSetupCodeBtn: "Save new setup code",
      savingNewSetupCodeBtn: "Saving setup code...",
      setupCodeMinError: "Setup code must be at least 6 characters long.",
      setupCodeMismatchError: "Setup codes do not match.",
      setupCodeResetSuccessMsg: "Setup code updated.",
      backToLoginLink: "Back to Login",
      backToCreateAccountLink: "Back to Create account",
      showPasswordAria: "Show password",
      hidePasswordAria: "Hide password",
      passwordMinError: "Password must be at least 10 characters long.",
      passwordMismatchError: "Passwords do not match.",
      networkError: "Network error. Please try again.",
      resetSuccessMsg: "Password updated and old sessions signed out. You are now logged in.",
      loggedInHeading: "Signed in",
      ownerAccessToggleLabel: "Owner access",
      goProfileBtn: "Profile",
      goHomeBtn: "Go to Summarize",
      logoutBtn: "Log out",
      signedInToast: "Signed in successfully.",
      accountCreatedToast: "Owner account created.",
    },
    profile: {
      pageTitle: "Profile",
      pageSubtitle: "Manage your personal details, security, API key, and setup code.",
      detailsHeading: "Personal details",
      nameLabel: "Name",
      usernameLabel: "Username",
      phoneLabel: "Phone",
      saveDetailsBtn: "Save changes",
      savingDetailsBtn: "Saving...",
      detailsSavedToast: "Personal details updated.",
      emailHeading: "Email",
      changeEmailBtn: "Change email",
      currentEmailLabel: "Saved email:",
      newEmailLabel: "New email address",
      newEmailPlaceholder: "new-email@example.com",
      currentPasswordLabel: "Current password",
      sendEmailOtpBtn: "Send verification code",
      sendingEmailOtpBtn: "Sending...",
      emailOtpSentLabel: "Enter the 6-digit verification code sent to {email}.",
      emailOtpCodeLabel: "6-digit verification code",
      verifyEmailOtpBtn: "Verify & update email",
      verifyingEmailOtpBtn: "Verifying...",
      cancelEmailChangeBtn: "Cancel",
      resendOtpBtn: "Resend code",
      resendCountdownLabel: "Resend in {seconds}s",
      emailUpdatedToast: "Email address updated.",
      emailNotConfiguredMsg: "Email service not configured",
      passwordHeading: "Password",
      newPasswordLabel: "New password",
      confirmNewPasswordLabel: "Confirm new password",
      changePasswordBtn: "Update password",
      changingPasswordBtn: "Updating...",
      passwordUpdatedToast: "Password updated.",
      passwordMinError: "Password must be at least 10 characters long.",
      passwordMismatchError: "Passwords do not match.",
      forgotPasswordLink: "Forgot password?",
      forgotPwConfirmPrompt:
        "Send a 6-digit verification code to your saved email to set a new password.",
      sendOtpBtn: "Send verification code",
      sendingOtpBtn: "Sending code...",
      otpSentToLabel: "Verification code sent to:",
      otpCodeLabel: "6-digit OTP code",
      otpCodePlaceholder: "123456",
      verifyOtpBtn: "Verify",
      verifyingOtpBtn: "Verifying...",
      createNewPasswordBtn: "Create new password",
      creatingNewPasswordBtn: "Updating password...",
      cancelForgotBtn: "Cancel",
      resetPasswordSuccessToast: "Password updated and old sessions signed out.",
      apiKeyHeading: "API key",
      serverKeyDetected: "Server key detected",
      noKeyFound: "No key found",
      apiKeyPrivacyNote:
        "Stored encrypted on the server with priority over the environment variable. Keys are never shown back in the browser.",
      editApiKeyBtn: "Edit API key",
      cancelEditKeyBtn: "Cancel",
      apiKeyInputLabel: "New Google Gemini API key",
      apiKeyInputPlaceholder: "AIza...",
      saveApiKeyBtn: "Verify and save key",
      savingApiKeyBtn: "Verifying...",
      apiKeyUpdatedToast: "Gemini API key verified and saved.",
      setupCodeHeading: "Setup code",
      setupCodeStatusOverride: "Custom code active",
      setupCodeStatusEnv: "Configured",
      setupCodeStatusMissing: "Not configured",
      setupCodePrivacyNote:
        "Stored hashed on the server and takes priority over the environment variable. Setup codes are never displayed.",
      newSetupCodeLabel: "New setup code",
      confirmSetupCodeLabel: "Confirm new setup code",
      setupCodePlaceholder: "At least 6 characters",
      updateSetupCodeBtn: "Update setup code",
      updatingSetupCodeBtn: "Updating setup code...",
      setupCodeUpdatedToast: "Setup code updated.",
      setupCodeMinError: "Setup code must be at least 6 characters long.",
      setupCodeMismatchError: "Setup codes do not match.",
      forgotSetupCodeLink: "Forgot setup code?",
      forgotSetupConfirmPrompt:
        "Send a 6-digit verification code to your saved email to replace your setup code.",
      setupCodeNewCardTitle: "Create new setup code",
      saveNewSetupCodeBtn: "Save new setup code",
      savingNewSetupCodeBtn: "Saving setup code...",
      setupCodeResetSuccessToast: "Setup code updated.",
      sessionsHeading: "Sessions",
      ownerAccessLabel: "Owner access",
      logoutBtn: "Log out",
      logoutAllBtn: "Log out of all devices",
      loggingOutAllBtn: "Signing out...",
      loggedOutAllToast: "Signed out of all devices.",
      dangerHeading: "Danger zone",
      dangerDescription:
        "Permanently delete the owner account, all active sessions, stored API key override, and verification records. You will become a normal user immediately.",
      deleteConfirmLabel: 'Type "DELETE" to confirm',
      deleteConfirmPlaceholder: "DELETE",
      deleteAccountBtn: "Delete account",
      deletingAccountBtn: "Deleting...",
      deleteConfirmMismatchError: 'Please type "DELETE" exactly to confirm.',
      accountDeletedToast: "Owner account permanently deleted.",
      networkError: "Network error. Please try again.",
      showPasswordAria: "Show password",
      hidePasswordAria: "Hide password",
    },
    footer: {
      brandDescription:
        "HinglishTube is a product of Siddharth Productions. Turn YouTube videos and transcripts into clean, timestamped study notes in Hinglish or English.",
      productCol: "Product",
      legalCol: "Legal",
      connectCol: "Connect",
      websiteLink: "Website",
      termsLink: "Terms & Conditions",
      privacyLink: "Privacy Policy",
      copyright: "© 2026 Siddharth Productions. All rights reserved.",
      studioCredit: "A Siddharth Production",
      feedbackNote: "Want to connect or share feedback? Reach out on social media.",
    },
    about: {
      pageTitle: "About HinglishTube",
      pageSubtitle:
        "A fast, distraction-free study companion that converts YouTube videos and long transcripts into structured Hinglish or English notes.",
      whatTitle: "What HinglishTube is",
      whatBody:
        "HinglishTube is a web application built to help students, developers, and lifelong learners convert YouTube lectures, tutorials, podcasts, and talks into organized study notes. Instead of scrubbing through long timelines to revise what you watched, you get a concise summary, timestamped topic notes, key takeaways, and explained terminology in either conversational Roman Hinglish or clear English.",
      whyTitle: "Why it exists",
      whyBody:
        "Most learners in India and around the world understand concepts fastest when notes read the way we naturally think and revise — clear English terminology blended with conversational Hindi (Hinglish), or crisp structured English. Watching a 2-hour lecture is easy once, but revising it later without clean notes takes hours. HinglishTube solves that gap in seconds.",
      howTitle: "How it works",
      howSteps: [
        {
          title: "1. Choose Short or Long video",
          body: "Select Short video if you want to summarize a quick YouTube clip directly from its link, or switch to Long video for lengthy lectures, podcasts, and full courses.",
        },
        {
          title: "2. Paste a YouTube link or the transcript",
          body: "In Short video mode, paste the public YouTube link. In Long video mode, copy the transcript directly from YouTube ('Show transcript') and paste it — our parser automatically strips hidden accessibility duration text and cleans timestamps.",
        },
        {
          title: "3. Your AI provider generates structured notes",
          body: "Our backend sends your video or chunked transcript to your selected AI provider using your API key, generating a TLDR, cohesive summary, timestamped important notes, key takeaways, and key terms in Hinglish or English.",
        },
        {
          title: "4. Read, copy, download, or save the notes",
          body: "View your notes in a clean two-column layout, copy or download them as Markdown files, and revisit them anytime from your browser's Saved Notes library.",
        },
      ],
      modesTitle: "Short vs Long video explained",
      modesShortTitle: "Short video mode",
      modesShortBody:
        "Best for quick explainers, coding overviews, and short talks. Just paste a public YouTube link and a video-capable AI provider analyzes it directly to extract crisp notes.",
      modesLongTitle: "Long video mode",
      modesLongBody:
        "Built specifically for 30-minute to multi-hour lectures. Long videos use a pasted transcript, which is much faster, avoids cloud IP blocks from YouTube, and processes text reliably in ~8,000-word chunks with live streaming and per-chunk caching.",
      featuresTitle: "Key Features",
      featuresList: [
        "Dual-mode workflow: direct YouTube link for short videos and clean pasted-transcript chunking for long videos.",
        "Independent output language choice (Roman Hinglish or English) plus a full EN / HI website interface toggle.",
        "Smart YouTube transcript cleaner that automatically strips glued accessibility labels (like '44 seconds' or '1 minute, 9 seconds'), noise tags, and preserves timestamps.",
        "Live Server-Sent Events (SSE) streaming with sequential chunk processing, automatic rate-limit fallback, and per-chunk retry.",
        "Local browser storage for Saved Notes and chunk caching, plus one-click Copy and Download Markdown export.",
        "Responsive edge-to-edge layout with light and dark modes.",
      ],
      tipsTitle: "Tips for best results",
      tipsList: [
        "In Long video mode, add an optional Video title if you want your saved note organized cleanly right away.",
        "Copy the transcript straight from YouTube's 'Show transcript' panel — timestamps do not need manual cleanup.",
        "Use the Notes language toggle to get Roman Hinglish explanations for complex English technical lectures, or pure English for formal documentation.",
        "Download finished notes as .md files to import directly into Notion, Obsidian, or GitHub study repositories.",
      ],
      limitsTitle: "Limitations",
      limitsList: [
        "AI-generated notes can contain mistakes or miss nuance — always verify critical facts, code, or formulas against the original source.",
        "Only public YouTube videos work in Short video mode (private, unlisted, or age-restricted videos cannot be accessed).",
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
            "HinglishTube is a web tool operated by Siddharth Productions (operator of HinglishTube) that generates AI-written summaries, timestamped study notes, takeaways, and key term explanations from public YouTube video links and user-provided transcripts using your selected AI provider API key.",
          ],
        },
        {
          id: "acceptable-use",
          title: "3. Acceptable Use",
          paragraphs: [
            "You may use HinglishTube strictly for lawful personal, study, research, and educational purposes. You agree not to abuse the service, attempt to bypass rate limits, disrupt or overload the backend, automate bulk scraping, or use the application for any unlawful purpose.",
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
            "When you submit a YouTube video link (in Short video mode) or paste transcript text and an optional video title (in Long video mode), that input is sent to our server and forwarded to the AI provider corresponding to your API key solely to generate your requested notes.",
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
          ],
        },
        {
          id: "provider-privacy",
          title: "7. AI Provider Processing",
          paragraphs: [
            "Content sent to your chosen AI provider for note generation (the YouTube video URL or pasted transcript text) is processed by that AI provider according to its own Privacy Policy and API terms.",
          ],
        },
        {
          id: "children",
          title: "8. Children's Privacy",
          paragraphs: [
            "HinglishTube is not intended for children under the age of 13, and Siddharth Productions (operator of HinglishTube) does not knowingly collect personal information from children under 13.",
          ],
        },
        {
          id: "contact",
          title: "9. Contact & Policy Changes",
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
            "A tool that turns YouTube videos into a summary, timestamped notes, key takeaways, and key terms using AI.",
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
            "Google Gemini, OpenAI, Anthropic, OpenRouter and Groq. The key must be valid and is verified when you save it.",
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
          id: "short-mode-unsupported-key",
          question: "Why does Short video mode not work with my key?",
          answer:
            "Analyzing a video directly from its link needs a provider that supports video input. If your provider does not, use Long video mode and paste the transcript instead.",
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
            "Short mode takes a YouTube link and analyzes the video directly. Long mode takes a pasted transcript, which is faster and more reliable for lengthy videos.",
        },
        {
          id: "how-to-get-transcript",
          question: "How do I get a video's transcript?",
          answer:
            "Open the video on YouTube, click '...more' under the description, choose 'Show transcript', select all the text, copy it, and paste it into the Long video box.",
        },
        {
          id: "mode-mismatch",
          question:
            "What happens if I paste a transcript in Short video mode, or a link in Long video mode?",
          answer:
            "The app shows an error and asks you to switch to the right mode. Short mode accepts only YouTube links, and Long mode accepts only pasted transcripts.",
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
      statusOwner: "Owner access",
      ownerAccessOnAria: "Owner access band karein",
      ownerAccessOffAria: "Owner access chalu karein",
      ownerAvatarAria: "Owner profile menu",
      ownerOnBadge: "ON",
      ownerOffBadge: "OFF",
      logoutBtn: "Log out",
      loggedOutToast: "Log out ho gaye.",
      ownerAccessEnabledToast: "Owner access chalu ho gaya.",
      ownerAccessDisabledToast: "Owner access band kar diya gaya.",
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
        "Ye provider Long video mode (transcript paste) mein kaam karta hai. Short video links ke liye Google Gemini zaroori hai.",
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
      heroTitle: "Kisi bhi YouTube video ko crisp study notes mein badlein.",
      heroSubtitle:
        "Short video mein seedha YouTube link paste karein, ya Long video mode mein poora transcript paste karke Hinglish ya English mein structured notes banayein.",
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
      transcriptLabel: "Video ka transcript yahan paste karein",
      transcriptHelper:
        "YouTube par video kholein, '...more' -> 'Show transcript' par click karein, poora text select karke copy aur yahan paste karein.",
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
        "Short video mode mein link ke saath ye provider supported nahi hai. Kripya Long video mode use karein aur transcript paste karein.",
      openApiKeyBtn: "API key settings kholein",
      apiKeyRequiredToast: "Notes banane ke liye pehle apni API key add karein.",
      apiKeyRequiredInline:
        "Notes banane se pehle kripya apni API key add aur verify karein.",
      ownerAccessDisabledAlert:
        "Aap owner hain. Service use karne ke liye Owner access chalu karein.",
      turnOnOwnerAccessBtn: "Owner access chalu karein",
      ownerKeyInvalidAlert:
        "Aapki API key delete ya expire ho chuki hai. Profile mein jaakar nayi Gemini key banayein ya paste karein.",
      goToProfileBtn: "Profile par jayein",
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
      watchOnYoutube: "YouTube par dekhein",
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
        "Home page par kisi short YouTube video ya pasted transcript se notes banayein — wo yahan save ho jayenge.",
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
    ownerPortal: {
      title: "Owner Portal",
      subtitle: "Apna session manage karne ke liye log in karein.",
      loginTab: "Login",
      createTab: "Create account",
      nameLabel: "Naam",
      namePlaceholder: "Aapka poora naam",
      usernameLabel: "Username",
      usernamePlaceholder: "Username daalein",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      phoneLabel: "Phone",
      phonePlaceholder: "+91 98765 43210",
      passwordLabel: "Password",
      passwordPlaceholder: "Kam se kam 10 characters",
      confirmPasswordLabel: "Confirm password",
      confirmPasswordPlaceholder: "Password dobara daalein",
      setupCodeLabel: "Setup code",
      setupCodePlaceholder: "Setup code daalein",
      serverKeyDetectedLabel: "Server key detected",
      serverKeyMissingNotice:
        "Server Gemini API key nahi mili. Account setup poora karne ke liye ek valid Google Gemini API key paste karein.",
      geminiKeyLabel: "Google Gemini API key",
      geminiKeyPlaceholder: "AIza...",
      forgotPasswordLink: "Password bhool gaye?",
      forgotSetupCodeLink: "Setup code bhool gaye?",
      noOwnerForSetupResetMsg: "No owner account exists yet. Use your configured setup code.",
      loginBtn: "Log in",
      loggingInBtn: "Log in ho raha hai...",
      createAccountBtn: "Account banayein",
      creatingAccountBtn: "Account ban raha hai...",
      resetTitle: "Password reset karein",
      resetStep1Subtitle:
        "Apni saved email par 6-digit verification code paane ke liye username (ya saved email) daalein.",
      resetStep2Subtitle:
        "Aapki saved email par bheja gaya 6-digit verification code daalein.",
      resetStep3Title: "Naya password banayein",
      resetStep3Subtitle:
        "Kam se kam 10 characters ka naya password chunein. Purane saare sessions log out ho jayenge.",
      resetSetupTitle: "Setup code reset karein",
      resetSetupConfirmSubtitle:
        "Saved owner email par 6-digit verification code paane ke liye confirm karein.",
      resetSetupStep2Subtitle:
        "Saved owner email par bheja gaya 6-digit verification code daalein.",
      resetSetupStep3Title: "Naya setup code set karein",
      resetSetupStep3Subtitle:
        "Naya setup code (kam se kam 6 characters) daalein aur confirm karein.",
      identifierLabel: "Username ya email",
      identifierPlaceholder: "Username ya email daalein",
      sendOtpBtn: "Verification code bhejein",
      sendingOtpBtn: "Code bhej rahe hain...",
      otpSentToLabel: "Verification code yahan bheja gaya:",
      otpCodeLabel: "6-digit OTP code",
      otpCodePlaceholder: "123456",
      verifyOtpBtn: "Verify",
      verifyingOtpBtn: "Verify ho raha hai...",
      resendOtpBtn: "Code dobara bhejein",
      resendCountdownLabel: "{seconds}s mein dobara bhej sakte hain",
      emailNotConfiguredMsg: "Email service not configured",
      newPasswordLabel: "Naya password",
      createNewPasswordBtn: "Create new password",
      creatingNewPasswordBtn: "Password update ho raha hai...",
      newSetupCodeLabel: "Naya setup code",
      newSetupCodePlaceholder: "Kam se kam 6 characters",
      confirmSetupCodeLabel: "Confirm setup code",
      confirmSetupCodePlaceholder: "Setup code dobara daalein",
      saveNewSetupCodeBtn: "Save new setup code",
      savingNewSetupCodeBtn: "Setup code save ho raha hai...",
      setupCodeMinError: "Setup code kam se kam 6 characters ka hona chahiye.",
      setupCodeMismatchError: "Setup codes match nahi kar rahe.",
      setupCodeResetSuccessMsg: "Setup code update ho gaya.",
      backToLoginLink: "Login par wapas jayein",
      backToCreateAccountLink: "Create account par wapas jayein",
      showPasswordAria: "Password dikhayein",
      hidePasswordAria: "Password chhupayein",
      passwordMinError: "Password kam se kam 10 characters ka hona chahiye.",
      passwordMismatchError: "Passwords match nahi kar rahe.",
      networkError: "Network error. Kripya dobara try karein.",
      resetSuccessMsg: "Password update ho gaya aur purane sessions band ho gaye. Aap ab log in hain.",
      loggedInHeading: "Signed in",
      ownerAccessToggleLabel: "Owner access",
      goProfileBtn: "Profile",
      goHomeBtn: "Summarize par jayein",
      logoutBtn: "Log out",
      signedInToast: "Successfully log in ho gaye.",
      accountCreatedToast: "Owner account ban gaya.",
    },
    profile: {
      pageTitle: "Profile",
      pageSubtitle: "Apni personal details, security, API key aur setup code manage karein.",
      detailsHeading: "Personal details",
      nameLabel: "Naam",
      usernameLabel: "Username",
      phoneLabel: "Phone",
      saveDetailsBtn: "Save changes",
      savingDetailsBtn: "Save ho raha hai...",
      detailsSavedToast: "Personal details update ho gayin.",
      emailHeading: "Email",
      changeEmailBtn: "Email badlein",
      currentEmailLabel: "Saved email:",
      newEmailLabel: "Naya email address",
      newEmailPlaceholder: "new-email@example.com",
      currentPasswordLabel: "Current password",
      sendEmailOtpBtn: "Verification code bhejein",
      sendingEmailOtpBtn: "Bhej rahe hain...",
      emailOtpSentLabel: "{email} par bheja gaya 6-digit code daalein.",
      emailOtpCodeLabel: "6-digit verification code",
      verifyEmailOtpBtn: "Verify aur email update karein",
      verifyingEmailOtpBtn: "Verify ho raha hai...",
      cancelEmailChangeBtn: "Cancel",
      resendOtpBtn: "Code dobara bhejein",
      resendCountdownLabel: "{seconds}s mein dobara bhejein",
      emailUpdatedToast: "Email address update ho gaya.",
      emailNotConfiguredMsg: "Email service not configured",
      passwordHeading: "Password",
      newPasswordLabel: "Naya password",
      confirmNewPasswordLabel: "Confirm new password",
      changePasswordBtn: "Password update karein",
      changingPasswordBtn: "Update ho raha hai...",
      passwordUpdatedToast: "Password update ho gaya.",
      passwordMinError: "Password kam se kam 10 characters ka hona chahiye.",
      passwordMismatchError: "Passwords match nahi kar rahe.",
      forgotPasswordLink: "Password bhool gaye?",
      forgotPwConfirmPrompt:
        "Naya password set karne ke liye apni saved email par 6-digit verification code bhejein.",
      sendOtpBtn: "Verification code bhejein",
      sendingOtpBtn: "Code bhej rahe hain...",
      otpSentToLabel: "Verification code yahan bheja gaya:",
      otpCodeLabel: "6-digit OTP code",
      otpCodePlaceholder: "123456",
      verifyOtpBtn: "Verify",
      verifyingOtpBtn: "Verify ho raha hai...",
      createNewPasswordBtn: "Create new password",
      creatingNewPasswordBtn: "Password update ho raha hai...",
      cancelForgotBtn: "Cancel",
      resetPasswordSuccessToast: "Password update ho gaya aur purane sessions band ho gaye.",
      apiKeyHeading: "API key",
      serverKeyDetected: "Server key detected",
      noKeyFound: "No key found",
      apiKeyPrivacyNote:
        "Server par encrypted store rehti hai aur env variable se pehle apply hoti hai. Key browser mein wapas nahi dikhayi jaati.",
      editApiKeyBtn: "Edit API key",
      cancelEditKeyBtn: "Cancel",
      apiKeyInputLabel: "Nayi Google Gemini API key",
      apiKeyInputPlaceholder: "AIza...",
      saveApiKeyBtn: "Verify aur save karein",
      savingApiKeyBtn: "Verify ho raha hai...",
      apiKeyUpdatedToast: "Gemini API key verify aur save ho gayi.",
      setupCodeHeading: "Setup code",
      setupCodeStatusOverride: "Custom code active",
      setupCodeStatusEnv: "Configured",
      setupCodeStatusMissing: "Not configured",
      setupCodePrivacyNote:
        "Server par hashed store hota hai aur env variable se pehle apply hota hai. Setup code kabhi dikhaya nahi jaata.",
      newSetupCodeLabel: "Naya setup code",
      confirmSetupCodeLabel: "Naya setup code confirm karein",
      setupCodePlaceholder: "Kam se kam 6 characters",
      updateSetupCodeBtn: "Update setup code",
      updatingSetupCodeBtn: "Update ho raha hai...",
      setupCodeUpdatedToast: "Setup code update ho gaya.",
      setupCodeMinError: "Setup code kam se kam 6 characters ka hona chahiye.",
      setupCodeMismatchError: "Setup codes match nahi kar rahe.",
      forgotSetupCodeLink: "Setup code bhool gaye?",
      forgotSetupConfirmPrompt:
        "Setup code reset karne ke liye apni saved email par 6-digit verification code bhejein.",
      setupCodeNewCardTitle: "Naya setup code banayein",
      saveNewSetupCodeBtn: "Save new setup code",
      savingNewSetupCodeBtn: "Setup code save ho raha hai...",
      setupCodeResetSuccessToast: "Setup code update ho gaya.",
      sessionsHeading: "Sessions",
      ownerAccessLabel: "Owner access",
      logoutBtn: "Log out",
      logoutAllBtn: "Log out of all devices",
      loggingOutAllBtn: "Log out ho raha hai...",
      loggedOutAllToast: "Saare devices se log out ho gaye.",
      dangerHeading: "Danger zone",
      dangerDescription:
        "Owner account, saare active sessions, stored API key override aur verification records ko hamesha ke liye delete karein. Aap turant normal user ban jayenge.",
      deleteConfirmLabel: 'Confirm karne ke liye "DELETE" type karein',
      deleteConfirmPlaceholder: "DELETE",
      deleteAccountBtn: "Delete account",
      deletingAccountBtn: "Delete ho raha hai...",
      deleteConfirmMismatchError: 'Confirm karne ke liye theek "DELETE" type karein.',
      accountDeletedToast: "Owner account hamesha ke liye delete ho gaya.",
      networkError: "Network error. Kripya dobara try karein.",
      showPasswordAria: "Password dikhayein",
      hidePasswordAria: "Password chhupayein",
    },
    footer: {
      brandDescription:
        "HinglishTube, Siddharth Productions ka ek product hai. YouTube videos aur transcripts ko Hinglish ya English mein saaf, timestamped study notes banayein.",
      productCol: "Product",
      legalCol: "Legal",
      connectCol: "Connect",
      websiteLink: "Website",
      termsLink: "Terms & Conditions",
      privacyLink: "Privacy Policy",
      copyright: "© 2026 Siddharth Productions. All rights reserved.",
      studioCredit: "A Siddharth Production",
      feedbackNote: "Connect karna ya feedback share karna ho toh social media par message karein.",
    },
    about: {
      pageTitle: "HinglishTube ke Baare Mein",
      pageSubtitle:
        "Ek tez aur clean study companion jo YouTube videos aur lambe transcripts ko structured Hinglish ya English notes mein badalta hai.",
      whatTitle: "HinglishTube kya hai",
      whatBody:
        "HinglishTube ek web app hai jo students, developers, aur learners ke liye banaya gaya hai taaki wo YouTube lectures, tutorials, podcasts aur talks ko crisp study notes mein badal sakein. Lambe videos ko baar-baar scrub karne ke bajay aapko TLDR, summary, timestamped topic notes, key takeaways, aur key terms milte hain — Roman Hinglish ya saaf English mein.",
      whyTitle: "Ye kyun banaya gaya",
      whyBody:
        "Hum mein se zyada log concepts tab sabse jaldi samajhte hain jab notes usi bhasha mein hon jisme hum sochte aur revise karte hain — English technical words ke saath natural conversational Hindi (Hinglish), ya crisp English. Ek 2 ghante ka lecture dekhna aasan hai, par bina notes ke revise karna mushkil. HinglishTube us problem ko solve karta hai.",
      howTitle: "Ye kaise kaam karta hai",
      howSteps: [
        {
          title: "1. Short ya Long video chunein",
          body: "Chhoti video ka link seedha analyze karne ke liye Short video chunein, aur lambe lectures ya courses ke liye Long video mode switch karein.",
        },
        {
          title: "2. YouTube link ya transcript paste karein",
          body: "Short mode mein public YouTube link paste karein. Long mode mein YouTube ke 'Show transcript' se text copy karke paste karein — hamara parser hidden duration labels hata kar timestamps saaf kar deta hai.",
        },
        {
          title: "3. Aapka AI provider notes banata hai",
          body: "Hamara backend aapki API key ke saath aapke chune hue AI provider ki madad se video ya chunked transcript ko analyze karta hai aur summary, timestamped notes, takeaways, aur key terms Hinglish ya English mein generate karta hai.",
        },
        {
          title: "4. Padhein, copy karein, download karein ya save rakhein",
          body: "Saaf two-column layout mein notes padhein, ek click mein Copy ya Markdown (.md) download karein, aur Saved Notes mein kabhi bhi wapas kholein.",
        },
      ],
      modesTitle: "Short vs Long video mode",
      modesShortTitle: "Short video mode",
      modesShortBody:
        "Chhote explainers, coding overviews, aur short talks ke liye best. Sirf public YouTube link paste karein aur video-capable AI provider seedha video dekh kar notes banata hai.",
      modesLongTitle: "Long video mode",
      modesLongBody:
        "30 minute se lekar kai ghanto ke lectures ke liye bana hai. Long videos pasted transcript use karte hain jo zyada fast, reliable, aur YouTube cloud IP blocks se free hota hai — har ~8,000 words ke chunk ko stream aur cache karta hai.",
      featuresTitle: "Mukhya Features",
      featuresList: [
        "Dual mode: chhoti videos ke liye direct YouTube link aur lambi videos ke liye clean pasted-transcript chunking.",
        "Notes ki language (Roman Hinglish ya English) aur website ki language (EN / HI) alag-alag choose karne ki suvidha.",
        "Smart transcript cleaner jo YouTube ke glued labels ('44 seconds', '1 minute, 9 seconds') aur noise tags hata kar real timestamps rakhta hai.",
        "Live SSE streaming, sequential processing, rate-limit fallback, aur failed chunks ke liye single-click Retry.",
        "Browser localStorage mein Saved Notes, per-chunk cache, aur Markdown (.md) export.",
        "Full-width responsive design light aur dark mode support ke saath.",
      ],
      tipsTitle: "Behtar results ke liye tips",
      tipsList: [
        "Long video mode mein optional Video title bhar dein taaki aapka saved note turant pehchan mein aaye.",
        "YouTube ke 'Show transcript' panel se seedha copy-paste karein — formatting khud saaf ho jayegi.",
        "Complex English lectures ko aasani se samajhne ke liye Notes language ko Hinglish par rakhein.",
        "Revision ke liye Markdown download karke Notion ya Obsidian mein save kar sakte hain.",
      ],
      limitsTitle: "Limitations",
      limitsList: [
        "AI se bane notes mein galtiyan ya chhoti details miss ho sakti hain — zaroori facts, code ya formulas ko original video se zaroor verify karein.",
        "Short video mode mein sirf public YouTube videos hi kaam karti hain (private ya restricted videos access nahi hotin).",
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
            "HinglishTube ek web tool hai jise Siddharth Productions (HinglishTube ke operator) operate karte hain, aur jo public YouTube video links aur user ke pasted transcripts se aapke chune hue AI provider ki API key ke zariye summaries, timestamped notes, takeaways, aur key terms generate karta hai.",
          ],
        },
        {
          id: "acceptable-use",
          title: "3. Sahi Upyog (Acceptable Use)",
          paragraphs: [
            "Aap HinglishTube ka upyog sirf personal, educational, aur legal purposes ke liye kar sakte hain. Service ka galat istemal karna, rate limits bypass karne ki koshish karna, backend par load daalna, ya kisi gair-kanooni kaam ke liye use karna mana hai.",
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
            "Jab aap Short video mode mein YouTube link ya Long video mode mein transcript text aur optional title submit karte hain, toh wo data hamare server ke through aapki API key wale AI provider ko sirf aapke notes generate karne ke liye bheja jaata hai.",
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
          ],
        },
        {
          id: "provider-privacy",
          title: "7. AI Provider Processing",
          paragraphs: [
            "Notes generate karne ke liye aapke chune hue AI provider ko bheja gaya content us provider ki apni Privacy Policy aur API terms ke anusaar process hota hai.",
          ],
        },
        {
          id: "children",
          title: "8. Bachon ki Privacy",
          paragraphs: [
            "Ye service 13 saal se kam umar ke bachon ke liye nahi hai aur Siddharth Productions (HinglishTube ke operator) jaan-boojh kar unse koi personal data collect nahi karte.",
          ],
        },
        {
          id: "contact",
          title: "9. Contact aur Policy Updates",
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
            "Ek tool jo AI ki madad se YouTube videos ko summary, timestamped notes, key takeaways, aur key terms mein badal deta hai.",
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
            "Google Gemini, OpenAI, Anthropic, OpenRouter aur Groq. Key valid honi chahiye aur save karte samay verify hoti hai.",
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
          id: "short-mode-unsupported-key",
          question: "Meri key ke saath Short video mode kyun kaam nahi kar raha?",
          answer:
            "Link se video ko seedha analyze karne ke liye aisa provider chahiye jo video input support karta ho. Agar aapka provider support nahi karta, toh Long video mode use karein aur transcript paste karein.",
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
            "Short mode YouTube link lekar video ko seedha analyze karta hai. Long mode pasted transcript par kaam karta hai, jo lambe videos ke liye zyada tez aur reliable hota hai.",
        },
        {
          id: "how-to-get-transcript",
          question: "Main kisi video ka transcript kaise nikaalun?",
          answer:
            "YouTube par video kholein, description ke neeche '...more' par click karein, 'Show transcript' chunein, poora text select karke copy karein aur Long video box mein paste kar dein.",
        },
        {
          id: "mode-mismatch",
          question:
            "Agar main Short video mode mein transcript paste kar doon, ya Long video mode mein link daal doon toh kya hoga?",
          answer:
            "App ek error dikhakar sahi mode par switch karne ko kahegi. Short mode sirf YouTube links accept karta hai, aur Long mode sirf pasted transcripts accept karta hai.",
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
