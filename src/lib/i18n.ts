export type AppLang = 'hi' | 'en';

export interface Translations {
  appName: string;
  tagline: string;
  signInTitle: string;
  signInDescription: string;
  signInPermissionNote: string;
  featureCreate: string;
  featureCreateDesc: string;
  featureEdit: string;
  featureEditDesc: string;
  featureMobile: string;
  featureMobileDesc: string;
  signInButton: string;
  signingIn: string;
  signInCancelled: string;
  checkingSession: string;
  navHome: string;
  navSheet: string;
  navAdd: string;
  navAccount: string;
  openSheetTitle: string;
  openSheetPlaceholder: string;
  openSheetButton: string;
  invalidSheetUrl: string;
  createNewSheet: string;
  createSheetSubtitle: string;
  recentSheetsTitle: string;
  noRecentSheets: string;
  noRecentSheetsDesc: string;
  openAgain: string;
  removeRecent: string;
  templatesTitle: string;
  templateExpenses: string;
  templateExpensesDesc: string;
  templateInventory: string;
  templateInventoryDesc: string;
  templateAttendance: string;
  templateAttendanceDesc: string;
  templateCustom: string;
  templateCustomDesc: string;
  sheetTitleLabel: string;
  tabNameLabel: string;
  columnsLabel: string;
  columnsHint: string;
  addColumn: string;
  createButton: string;
  creating: string;
  cancel: string;
  confirm: string;
  delete: string;
  save: string;
  saving: string;
  edit: string;
  refresh: string;
  exportCsv: string;
  openInSheets: string;
  searchPlaceholder: string;
  viewCards: string;
  viewTable: string;
  addRow: string;
  editRow: string;
  deleteRow: string;
  rowsLabel: string;
  colsLabel: string;
  emptySheetTitle: string;
  emptySheetDesc: string;
  noSearchMatches: string;
  clearSearch: string;
  noSheetSelectedTitle: string;
  noSheetSelectedDesc: string;
  backToHome: string;
  sessionExpired: string;
  reconnectGoogle: string;
  retry: string;
  signOut: string;
  accountTitle: string;
  accountConnected: string;
  languageLabel: string;
  privacyNote: string;
  confirmAddTitle: string;
  confirmAddDesc: (tabName: string) => string;
  confirmEditTitle: string;
  confirmEditDesc: (rowNum: number, tabName: string) => string;
  confirmDeleteTitle: string;
  confirmDeleteDesc: (rowNum: number, tabName: string) => string;
  confirmRemoveRecentTitle: string;
  confirmRemoveRecentDesc: (title: string) => string;
  rowLabel: string;
  colFallback: (index: number) => string;
  fieldRequiredError: string;
  successAdded: string;
  successUpdated: string;
  successDeleted: string;
  successCreated: string;
  close: string;
  setupHeadersTitle: string;
  setupHeadersDesc: string;
  setupHeadersAction: string;
  confirmSetupHeadersTitle: string;
  confirmSetupHeadersDesc: (tabName: string) => string;
  lastOpened: string;
}

export const translations: Record<AppLang, Translations> = {
  hi: {
    appName: 'SheetMate',
    tagline: 'मोबाइल-फर्स्ट Google Sheets ऐप',
    signInTitle: 'अपना Google Sheets डेटा फोन से आसानी से संभालें',
    signInDescription:
      'SheetMate आपके Google खाते से जुड़कर आपको नई स्प्रेडशीट बनाने, मौजूदा शीट खोलने, डेटा खोजने और सुरक्षित रूप से रो जोड़ने, बदलने या हटाने की सुविधा देता है।',
    signInPermissionNote:
      'साइन इन करने पर यह ऐप केवल आपकी अनुमति से Google Sheets डेटा तक पहुँच बनाएगा। आपका डेटा सीधे आपके Google खाते में सुरक्षित रहता है।',
    featureCreate: 'रेडीमेड टेम्पलेट्स',
    featureCreateDesc: 'खर्च, दुकान स्टॉक या अटेंडेंस के लिए तुरंत नई शीट बनाएं।',
    featureEdit: 'सुरक्षित बदलाव',
    featureEditDesc: 'हर डेटा जोड़ने, बदलने या हटाने से पहले स्पष्ट पुष्टि माँगी जाती है।',
    featureMobile: 'Android फ्रेंडली',
    featureMobileDesc: 'बड़े टच बटन और कार्ड व्यू के साथ एक हाथ से आसान उपयोग।',
    signInButton: 'Sign in with Google',
    signingIn: 'जुड़ रहा है...',
    signInCancelled: 'साइन इन रद्द हुआ या पॉप-अप ब्लॉक था। कृपया पॉप-अप अनुमति देकर फिर प्रयास करें।',
    checkingSession: 'सेशन जाँच रहे हैं...',
    navHome: 'होम',
    navSheet: 'शीट',
    navAdd: 'जोड़ें',
    navAccount: 'खाता',
    openSheetTitle: 'मौजूदा Google Sheet खोलें',
    openSheetPlaceholder: 'Google Sheet का लिंक (URL) या ID पेस्ट करें',
    openSheetButton: 'खोलें',
    invalidSheetUrl: 'कृपया सही Google Sheet लिंक या स्प्रेडशीट ID दर्ज करें।',
    createNewSheet: 'नई शीट बनाएं',
    createSheetSubtitle: 'टेम्पलेट चुनें या अपने कॉलम के साथ कस्टम शीट शुरू करें।',
    recentSheetsTitle: 'हाल में खोली गई शीट्स',
    noRecentSheets: 'अभी कोई शीट नहीं खुली है',
    noRecentSheetsDesc: 'ऊपर नई शीट बनाएं या किसी मौजूदा Google Sheet का लिंक पेस्ट करें।',
    openAgain: 'खोलें',
    removeRecent: 'सूची से हटाएं',
    templatesTitle: 'टेम्पलेट चुनें',
    templateExpenses: 'दैनिक खर्च',
    templateExpensesDesc: 'तारीख, आइटम, श्रेणी, राशि, भुगतान तरीका, नोट्स',
    templateInventory: 'दुकान स्टॉक',
    templateInventoryDesc: 'कोड, सामान का नाम, मात्रा, कीमत, सप्लायर, तारीख',
    templateAttendance: 'उपस्थिति रजिस्टर',
    templateAttendanceDesc: 'तारीख, नाम, पद, स्थिति, समय, टिप्पणी',
    templateCustom: 'कस्टम शीट',
    templateCustomDesc: 'अपनी पसंद के नाम और कॉलम तय करें',
    sheetTitleLabel: 'स्प्रेडशीट का नाम',
    tabNameLabel: 'टैब (शीट) का नाम',
    columnsLabel: 'कॉलम के नाम',
    columnsHint: 'पहली पंक्ति में ये हेडिंग जुड़ेंगी।',
    addColumn: 'कॉलम जोड़ें',
    createButton: 'शीट बनाएं',
    creating: 'बना रहा है...',
    cancel: 'रद्द करें',
    confirm: 'पुष्टि करें',
    delete: 'हटाएं',
    save: 'सहेजें',
    saving: 'सहेज रहा है...',
    edit: 'बदलें',
    refresh: 'रिफ्रेश',
    exportCsv: 'CSV डाउनलोड',
    openInSheets: 'Google Sheets में खोलें',
    searchPlaceholder: 'रिकॉर्ड खोजें...',
    viewCards: 'कार्ड',
    viewTable: 'तालिका',
    addRow: 'नई एंट्री',
    editRow: 'एंट्री बदलें',
    deleteRow: 'एंट्री हटाएं',
    rowsLabel: 'एंट्रीज़',
    colsLabel: 'कॉलम',
    emptySheetTitle: 'इस टैब में अभी कोई एंट्री नहीं है',
    emptySheetDesc: 'पहली एंट्री जोड़ने के लिए नीचे "नई एंट्री" बटन दबाएं।',
    noSearchMatches: 'इस खोज के लिए कोई रिकॉर्ड नहीं मिला।',
    clearSearch: 'खोज साफ करें',
    noSheetSelectedTitle: 'कोई शीट चुनी नहीं गई है',
    noSheetSelectedDesc: 'होम से कोई शीट चुनें, लिंक पेस्ट करें या नई शीट बनाएं।',
    backToHome: 'होम पर जाएं',
    sessionExpired: 'आपका Google सेशन समाप्त हो गया है। डेटा लोड करने के लिए कृपया फिर से साइन इन करें।',
    reconnectGoogle: 'फिर से साइन इन करें',
    retry: 'फिर प्रयास करें',
    signOut: 'साइन आउट करें',
    accountTitle: 'Google खाता',
    accountConnected: 'Google Sheets से जुड़ा हुआ',
    languageLabel: 'भाषा / Language',
    privacyNote: 'आपका एक्सेस टोकन केवल चालू सेशन में मेमोरी के अंदर रहता है और ब्राउज़र स्टोरेज में सेव नहीं होता।',
    confirmAddTitle: 'नई एंट्री जोड़ें?',
    confirmAddDesc: (tabName) => `क्या आप "${tabName}" टैब के अंत में यह नई पंक्ति जोड़ना चाहते हैं?`,
    confirmEditTitle: 'एंट्री अपडेट करें?',
    confirmEditDesc: (rowNum, tabName) =>
      `क्या आप "${tabName}" टैब की पंक्ति #${rowNum} को नई जानकारी से अपडेट करना चाहते हैं?`,
    confirmDeleteTitle: 'एंट्री हटाएं?',
    confirmDeleteDesc: (rowNum, tabName) =>
      `क्या आप वाकई "${tabName}" टैब से पंक्ति #${rowNum} को स्थायी रूप से हटाना चाहते हैं? इसे वापस नहीं लाया जा सकता।`,
    confirmRemoveRecentTitle: 'हाल की सूची से हटाएं?',
    confirmRemoveRecentDesc: (title) =>
      `"${title}" को केवल इस ऐप की सूची से हटाया जाएगा। आपकी असली Google Sheet सुरक्षित रहेगी।`,
    rowLabel: 'पंक्ति',
    colFallback: (index) => `कॉलम ${index + 1}`,
    fieldRequiredError: 'कृपया कम से कम एक मान या आवश्यक फ़ील्ड भरें।',
    successAdded: 'नई एंट्री Google Sheet में जुड़ गई।',
    successUpdated: 'पंक्ति अपडेट हो गई।',
    successDeleted: 'पंक्ति हटा दी गई।',
    successCreated: 'नई Google Sheet बन गई।',
    close: 'बंद करें',
    setupHeadersTitle: 'यह टैब खाली है',
    setupHeadersDesc: 'पहले इस टैब में कॉलम हेडिंग (जैसे तारीख, विवरण, राशि) जोड़ें ताकि एंट्री जोड़ना आसान हो।',
    setupHeadersAction: 'हेडिंग जोड़ें',
    confirmSetupHeadersTitle: 'कॉलम हेडिंग जोड़ें?',
    confirmSetupHeadersDesc: (tabName) =>
      `क्या आप "${tabName}" टैब की पहली पंक्ति में ये कॉलम हेडिंग जोड़ना चाहते हैं?`,
    lastOpened: 'पिछली बार खोला',
  },
  en: {
    appName: 'SheetMate',
    tagline: 'Mobile-first Google Sheets app',
    signInTitle: 'Manage your Google Sheets smoothly from Android',
    signInDescription:
      'SheetMate connects to your Google account so you can create new spreadsheets, open existing sheets, search records, and safely add, edit, or delete rows.',
    signInPermissionNote:
      'When you sign in, this app accesses Google Sheets only with your permission. Your data stays directly in your Google account.',
    featureCreate: 'Ready templates',
    featureCreateDesc: 'Create sheets for expenses, shop inventory, or attendance in seconds.',
    featureEdit: 'Safe updates',
    featureEditDesc: 'Every add, edit, or delete asks for explicit confirmation first.',
    featureMobile: 'Android friendly',
    featureMobileDesc: 'Large touch controls and card view built for one-handed use.',
    signInButton: 'Sign in with Google',
    signingIn: 'Connecting...',
    signInCancelled: 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.',
    checkingSession: 'Checking session...',
    navHome: 'Home',
    navSheet: 'Sheet',
    navAdd: 'Add',
    navAccount: 'Account',
    openSheetTitle: 'Open existing Google Sheet',
    openSheetPlaceholder: 'Paste a Google Sheet URL or ID',
    openSheetButton: 'Open',
    invalidSheetUrl: 'Please enter a valid Google Sheet URL or spreadsheet ID.',
    createNewSheet: 'Create new sheet',
    createSheetSubtitle: 'Pick a template or define your own columns.',
    recentSheetsTitle: 'Recent sheets',
    noRecentSheets: 'No sheets opened yet',
    noRecentSheetsDesc: 'Create a new sheet above or paste an existing Google Sheet link.',
    openAgain: 'Open',
    removeRecent: 'Remove from list',
    templatesTitle: 'Choose a template',
    templateExpenses: 'Daily Expenses',
    templateExpensesDesc: 'Date, Item, Category, Amount, Payment Mode, Notes',
    templateInventory: 'Shop Inventory',
    templateInventoryDesc: 'Item Code, Product, Quantity, Unit Price, Supplier, Updated',
    templateAttendance: 'Attendance Log',
    templateAttendanceDesc: 'Date, Name, Role, Status, Check-in, Remarks',
    templateCustom: 'Custom Sheet',
    templateCustomDesc: 'Choose your own title and column names',
    sheetTitleLabel: 'Spreadsheet title',
    tabNameLabel: 'Tab name',
    columnsLabel: 'Column headers',
    columnsHint: 'These will be added to the first row.',
    addColumn: 'Add column',
    createButton: 'Create sheet',
    creating: 'Creating...',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    save: 'Save',
    saving: 'Saving...',
    edit: 'Edit',
    refresh: 'Refresh',
    exportCsv: 'Export CSV',
    openInSheets: 'Open in Sheets',
    searchPlaceholder: 'Search records...',
    viewCards: 'Cards',
    viewTable: 'Table',
    addRow: 'Add entry',
    editRow: 'Edit entry',
    deleteRow: 'Delete entry',
    rowsLabel: 'rows',
    colsLabel: 'columns',
    emptySheetTitle: 'No entries in this tab yet',
    emptySheetDesc: 'Tap "Add entry" to add the first row to this sheet.',
    noSearchMatches: 'No rows match your search.',
    clearSearch: 'Clear search',
    noSheetSelectedTitle: 'No sheet selected',
    noSheetSelectedDesc: 'Pick a recent sheet, paste a URL, or create a new spreadsheet from Home.',
    backToHome: 'Go to Home',
    sessionExpired: 'Your Google session expired. Please sign in again to continue.',
    reconnectGoogle: 'Sign in again',
    retry: 'Retry',
    signOut: 'Sign out',
    accountTitle: 'Google Account',
    accountConnected: 'Connected to Google Sheets',
    languageLabel: 'Language / भाषा',
    privacyNote: 'Your access token is kept only in memory for this session and never saved to browser storage.',
    confirmAddTitle: 'Add new entry?',
    confirmAddDesc: (tabName) => `Append this new row to the "${tabName}" tab?`,
    confirmEditTitle: 'Update entry?',
    confirmEditDesc: (rowNum, tabName) =>
      `Overwrite row #${rowNum} in "${tabName}" with your updated values?`,
    confirmDeleteTitle: 'Delete entry?',
    confirmDeleteDesc: (rowNum, tabName) =>
      `Permanently delete row #${rowNum} from "${tabName}"? This action cannot be undone.`,
    confirmRemoveRecentTitle: 'Remove from recent list?',
    confirmRemoveRecentDesc: (title) =>
      `Remove "${title}" from this app's list only. Your actual Google Sheet will not be deleted.`,
    rowLabel: 'Row',
    colFallback: (index) => `Column ${index + 1}`,
    fieldRequiredError: 'Please fill in at least one field.',
    successAdded: 'Entry added to Google Sheet.',
    successUpdated: 'Row updated.',
    successDeleted: 'Row deleted.',
    successCreated: 'New Google Sheet created.',
    close: 'Close',
    setupHeadersTitle: 'This tab is empty',
    setupHeadersDesc: 'Add column headers first (such as Date, Item, Amount) so entries stay organized.',
    setupHeadersAction: 'Set up headers',
    confirmSetupHeadersTitle: 'Add column headers?',
    confirmSetupHeadersDesc: (tabName) =>
      `Write these column headers into row 1 of "${tabName}"?`,
    lastOpened: 'Last opened',
  },
};
