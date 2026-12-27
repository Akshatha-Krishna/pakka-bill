export type Language = 'en' | 'hi';

export type TranslationVars = Record<string, string | number>;

export const LANGUAGES: ReadonlyArray<{ code: Language; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'hi', label: 'हिंदी', short: 'हिं' },
];

const en = {
  'app.title': 'Pakka Bill — Every bill, a promise kept',
  'app.skip': 'Skip to content',
  'app.brandAria': 'Pakka Bill, back to the ledger',
  'app.brandName': 'Pakka Bill',
  'app.brandTag': 'Warranty ledger',
  'app.mainAria': 'Pakka Bill',
  'app.addPurchase': 'Add purchase',
  'app.backToPurchase': 'Back to purchase',
  'app.backToLedger': 'Back to ledger',
  'app.language': 'Language',
  'app.footerPrivacy': 'Your bills stay in this browser, on this device.',
  'app.footerNote': 'Pakka Bill · Every bill, a promise kept.',
  'app.dismissToast': 'Dismiss notification',
  'app.toastAdded': 'Purchase added to your ledger.',
  'app.toastSaved': 'Changes saved to your ledger.',
  'app.toastRemoved': 'Purchase removed from your ledger.',
  'app.toastComplaintSaved': 'Complaint saved to this item\u2019s history.',
  'app.toastComplaintStatus': 'Complaint marked {status}.',
  'app.toastComplaintDeleted': 'Complaint deleted from this item\u2019s history.',
  'app.loadError': 'Pakka Bill could not load your purchases from local storage.',
  'app.notFoundTitle': 'This purchase isn\u2019t in your ledger.',
  'app.notFoundBody':
    'It may have been deleted, or the link belongs to a different browser. Your saved purchases are still waiting on the home screen.',
  'app.notFoundBrokenBody':
    'It may have been deleted, or the link belongs to a different browser. Pick another item from your saved purchases to start a complaint.',
  'app.backupLink': 'Backup & restore',

  'status.covered': 'Covered',
  'status.endingSoon': 'Ending soon',
  'status.expired': 'Expired',
  'status.detail.expiresToday': 'Expires today',
  'status.detail.oneDayLeft': '1 day left',
  'status.detail.daysLeft': '{days} days left',
  'status.detail.endedYesterday': 'Ended yesterday',
  'status.detail.endedDaysAgo': 'Ended {days} days ago',
  'status.timelineAria': 'Warranty period {progress}% elapsed',
  'status.coveredThrough': 'Covered through',
  'status.coveredUntil': 'Covered until',
  'status.warrantyEnded': 'Warranty ended',
  'status.bought': 'Bought',

  'filter.all': 'All',
  'filter.group': 'Filter by warranty status',

  'home.eyebrow': 'Your warranty ledger',
  'home.titleLine1': 'Every bill,',
  'home.titleEm': 'a promise',
  'home.titleLine2': 'kept.',
  'home.lede':
    'Keep the bill, remember the date, and know exactly when each purchase stops being covered.',
  'home.privacy': 'Stored privately in this browser. No account, no cloud.',
  'home.somethingBroke': 'Something broke',
  'home.watchLabel': 'Warranty watch',
  'home.onDevice': 'On device',
  'home.cleanHeadline': 'A clean ledger,',
  'home.cleanHeadlineEm': 'ready when you are.',
  'home.cleanSub':
    'Add a purchase and its warranty length. We\u2019ll keep an eye on the end date.',
  'home.watchCovered': '{active} of {total} purchases are still covered.',
  'home.watchCoveredOne': '1 purchase is still covered.',
  'home.watchEndedOne': 'The warranty has ended.',
  'home.watchEndedAll': 'All {total} warranties have ended.',
  'home.watchLegendAria': 'Purchases by warranty status',
  'home.totalLogged': 'Total logged',
  'home.addFirst': 'Add your first purchase',
  'home.addPurchase': 'Add a purchase',
  'home.emptyTitle': 'No bills in the ledger yet.',
  'home.emptyBody':
    'Add your first purchase with its warranty length, and we\u2019ll keep track of when cover ends.',
  'home.loadSample': 'Load sample data',
  'home.sampleNote':
    'Sample entries are marked and can be removed anytime.',
  'home.sampleBanner': 'Sample entries are included in this ledger.',
  'home.removeSamples': 'Remove sample data',
  'home.ledgerEyebrow': 'The ledger',
  'home.ledgerTitle': 'Your purchases',
  'home.sortNote': 'Still covered first, then recently expired',
  'home.searchLabel': 'Search purchases',
  'home.searchPlaceholder': 'Search item, brand, shop or serial',
  'home.clearSearch': 'Clear search',
  'home.metaEmpty': 'Your ledger is empty',
  'home.metaShowing': 'Showing {visible} of {total}',
  'home.metaAll': '{count} · still covered first, then recently expired',
  'home.purchaseOne': '1 purchase',
  'home.purchaseMany': '{count} purchases',
  'home.emptySearchTitle': 'No purchases to show',
  'home.emptyFilterTitle': 'No {status} purchases right now',
  'home.emptySearchMatch': 'No matches for \u201C{query}\u201D',
  'home.emptySearchBody':
    'Try a different search, or clear the filters to see the whole ledger again.',
  'home.clearFilters': 'Clear search & filters',

  'card.categoryFallback': 'Purchase',
  'card.boughtOn': 'Bought {date}',
  'card.editAria': 'Edit {name}',
  'card.editTitle': 'Edit purchase',
  'card.complaintInProgress': 'Complaint in progress',
  'card.openComplaint': 'Open complaint',
  'card.complaintInProgressTitle': 'A complaint for this item is in progress',
  'card.openComplaintTitle': 'This item has an open complaint',
  'card.viewDetails': 'View details',
  'card.sampleBadge': 'Sample',

  'detail.record': 'Purchase record',
  'detail.somethingBroke': 'Something broke',
  'detail.edit': 'Edit purchase',
  'detail.kickerFallback': 'Purchase',
  'detail.boughtAtPrefix': 'Bought at {shop} on ',
  'detail.boughtOnPrefix': 'Bought on ',
  'detail.boughtSuffix': '',
  'detail.purchaseDate': 'Purchase date',
  'detail.price': 'Price',
  'detail.category': 'Category',
  'detail.brand': 'Brand',
  'detail.shop': 'Shop',
  'detail.warrantyLength': 'Warranty length',
  'detail.serialNumber': 'Serial number',
  'detail.supportContact': 'Support contact',
  'detail.notes': 'Notes',
  'detail.purchaseDetails': 'Purchase details',
  'detail.timelineNote':
    '{progress}% of the warranty period has passed. Cover lasts through the end date.',
  'detail.theBill': 'The bill',
  'detail.savedOnDevice': 'Saved on this device',
  'detail.noBill': 'No bill attached yet.',
  'detail.noBillBody':
    'Add a photo or PDF anytime so the proof stays with the purchase.',
  'detail.addBill': 'Add a bill',
  'detail.removeTitle': 'Remove this record',
  'detail.removeBody':
    'Deleting removes the purchase, its attached bill and complaint history from this browser. It can\u2019t be undone.',
  'detail.deleteButton': 'Delete purchase',
  'detail.deleteError': 'We couldn\u2019t delete this purchase. Please try again.',
  'detail.addReminder': 'Add calendar reminder',
  'detail.reminderAria': 'Download a calendar reminder for {name}',

  'dialog.deletePurchaseTitle': 'Delete this purchase?',
  'dialog.deletePurchaseBody':
    '{item} and its attached bill and complaint history will be removed from this browser. This can\u2019t be undone.',
  'dialog.deletePurchaseConfirm': 'Delete purchase',
  'dialog.deleting': 'Deleting\u2026',
  'dialog.keepIt': 'Keep it',

  'form.eyebrowEdit': 'Edit entry',
  'form.eyebrowNew': 'New entry',
  'form.titleEdit': 'Edit this purchase',
  'form.titleNew': 'Add a purchase',
  'form.ledeEdit':
    'Update the details or swap out the bill. Everything stays on this device.',
  'form.ledeNew':
    'Only the item name, purchase date and warranty length are required. Add the rest when you have it handy.',
  'form.errorTitle': 'We couldn\u2019t save this purchase.',
  'form.errorFallback':
    'Something went wrong while saving. Please try again.',
  'form.sectionPurchase': 'The purchase',
  'form.sectionPurchaseSub': 'What did you buy, and where did you buy it?',
  'form.sectionWarranty': 'The warranty',
  'form.sectionWarrantySub':
    'We add calendar months to the purchase date and clamp to the last day of shorter months.',
  'form.sectionBill': 'The bill',
  'form.sectionBillSub':
    'Keep the proof with the purchase. The file is saved only in this browser.',
  'form.itemName': 'Item name',
  'form.itemNamePlaceholder': 'e.g. Sony WH-1000XM5 headphones',
  'form.category': 'Category',
  'form.categoryPlaceholder': 'e.g. Electronics',
  'form.brand': 'Brand',
  'form.brandPlaceholder': 'e.g. Sony',
  'form.shop': 'Shop',
  'form.shopPlaceholder': 'e.g. Croma, Bengaluru',
  'form.purchaseDate': 'Purchase date',
  'form.price': 'Price (₹)',
  'form.warrantyMonths': 'Warranty length (months)',
  'form.quickAria': 'Quick warranty lengths',
  'form.monthsShort': '{months} mo',
  'form.previewEmpty':
    'Pick a purchase date and warranty length to see when cover ends.',
  'form.serialNumber': 'Serial number',
  'form.serialPlaceholder': 'e.g. SN-4821-A7',
  'form.supportContact': 'Support phone or email',
  'form.supportPlaceholder': 'e.g. 1800 123 4567 or care@brand.in',
  'form.notes': 'Notes',
  'form.notesPlaceholder':
    'Return window, replacement details, repair history\u2026',
  'form.uploadPrompt': 'Drop a bill here, or ',
  'form.uploadBrowse': 'browse files',
  'form.uploadHint': 'JPG, PNG, WebP, GIF, HEIC or PDF · up to 12 MB',
  'form.replace': 'Replace',
  'form.remove': 'Remove',
  'form.cancel': 'Cancel',
  'form.saving': 'Saving\u2026',
  'form.saveChanges': 'Save changes',
  'form.savePurchase': 'Save purchase',
  'form.billAttachError':
    'That file could not be attached. Please choose another one.',

  'category.electronics': 'Electronics',
  'category.mobile': 'Mobile & Tablet',
  'category.appliance': 'Appliance',
  'category.kitchen': 'Kitchen',
  'category.furniture': 'Furniture',
  'category.fashion': 'Fashion',
  'category.vehicle': 'Vehicle',
  'category.fitness': 'Fitness',
  'category.other': 'Other',

  'valid.itemNameRequired': 'Give this purchase a name.',
  'valid.itemNameMax':
    'Keep the item name to {max} characters or fewer.',
  'valid.optionalMax': 'Keep the {field} to {max} characters or fewer.',
  'valid.field.category': 'category',
  'valid.field.brand': 'brand',
  'valid.field.shop': 'shop',
  'valid.field.serialNumber': 'serial number',
  'valid.field.supportContact': 'support contact',
  'valid.field.notes': 'notes',
  'valid.purchaseDateRequired': 'Choose the purchase date.',
  'valid.purchaseDateInvalid': 'Enter a valid purchase date.',
  'valid.priceInvalid':
    'Enter a valid price in rupees, like 24999 or 24999.50.',
  'valid.priceTooLarge': 'That price looks too large.',
  'valid.warrantyRequired': 'Enter the warranty length in months.',
  'valid.warrantyWhole': 'Use a whole number of months, like 6 or 12.',
  'valid.warrantyMin': 'Warranty length must be at least 1 month.',
  'valid.warrantyMax':
    'Keep warranty length to {max} months or fewer.',
  'valid.faultRequired': 'Choose the date the fault started.',
  'valid.faultInvalid': 'Enter a valid date for when the fault started.',
  'valid.faultBeforePurchase':
    'The fault date cannot be before the purchase date.',
  'valid.faultFuture': 'The fault date cannot be in the future.',

  'media.unsupported':
    'Please choose an image (JPG, PNG, WebP, GIF, HEIC) or a PDF.',
  'media.empty': 'That file is empty. Please choose another bill.',
  'media.tooLarge':
    'That bill is larger than 12 MB. Please choose a smaller file.',

  'fault.required': 'Choose the date the fault started.',
  'fault.invalid': 'Enter a valid date for when the fault started.',
  'fault.beforePurchase': 'The fault date cannot be before the purchase date.',
  'fault.future': 'The fault date cannot be in the future.',

  'broken.eyebrow': 'Something broke',
  'broken.title': 'Something broke',
  'broken.titleAlt': 'Tell us what went wrong',
  'broken.emptyLede':
    'Save the purchase first, then you can log what went wrong and build a complaint message.',
  'broken.emptyTitle': 'No purchases to complain about yet.',
  'broken.emptyBody':
    'Add the item and its warranty length to start a complaint.',
  'broken.lede':
    'Pick the item, describe the fault and check whether it is covered today. We\u2019ll turn it into a message you can edit and send.',
  'broken.saveErrorTitle': 'We couldn\u2019t save this complaint.',
  'broken.saveErrorFallback':
    'Something went wrong while saving the complaint. Please try again.',
  'broken.sectionFault': 'The fault',
  'broken.sectionFaultSub':
    'Which item broke, what happened, and when did it start?',
  'broken.item': 'Item',
  'broken.bought': 'Bought {date}',
  'broken.changeItem': 'Change item',
  'broken.chooseItem': 'Choose an item',
  'broken.itemRequired': 'Choose the item that broke.',
  'broken.whatWrong': 'What is wrong?',
  'broken.faultPlaceholder':
    'e.g. The screen flickers and turns off on its own.',
  'broken.faultRequired': 'Describe what is wrong with the item.',
  'broken.faultMax':
    'Keep the fault description to {max} characters or fewer.',
  'broken.whenStarted': 'When did the fault start?',
  'broken.dateHint':
    'It cannot be in the future or before the purchase date ({date}).',
  'broken.chooseItemFirst': 'Choose the item first.',
  'broken.sectionCoverage': 'Coverage today',
  'broken.sectionCoverageSub':
    'Whether the warranty still covers this item right now.',
  'broken.coveredToday': 'Covered today',
  'broken.notCoveredToday': 'Not covered today',
  'broken.endingSoonNote': 'Ending soon, but still covered today',
  'broken.daysLeft': 'Days left',
  'broken.startedWhileCovered':
    'The fault started on {start}, while the item was still covered. The warranty has since ended on {end}.',
  'broken.sectionMessage': 'Your message',
  'broken.sectionMessageSub':
    'Edit the draft before sending. Nothing is sent automatically.',
  'broken.messageLanguage': 'Message language',
  'broken.messageLabel': 'Complaint message',
  'broken.messagePlaceholder':
    'Describe the fault and pick the date it started to build your message.',
  'broken.messagePlaceholderNoItem':
    'Choose an item first to build your message.',
  'broken.messageRequired':
    'Add a message to save with this complaint.',
  'broken.messageEditedHint':
    'You have edited this message. Switching language will ask before replacing your edits.',
  'broken.messageAutoHint':
    'This draft is built from the saved purchase details and updates as you fill in the fault.',
  'broken.cancel': 'Cancel',
  'broken.saving': 'Saving\u2026',
  'broken.save': 'Save complaint',
  'broken.replaceTitle': 'Replace your edited message?',
  'broken.replaceDesc':
    'Switching the message to {language} will replace the edits you made with a fresh template. Your edits will be lost.',
  'broken.keepEdits': 'Keep my edits',
  'broken.switchTo': 'Switch to {language}',

  'complaints.title': 'Complaints',
  'complaints.noneLogged': 'None logged',
  'complaints.countOne': '1 complaint',
  'complaints.countMany': '{count} complaints',
  'complaints.emptyTitle': 'No complaints logged yet.',
  'complaints.emptyBody':
    'If something breaks, describe the fault and keep the message and status here with the purchase.',
  'complaints.somethingBroke': 'Something broke',
  'complaints.statusLabel': 'Status',
  'complaints.status.open': 'Open',
  'complaints.status.inProgress': 'In progress',
  'complaints.status.resolved': 'Resolved',
  'complaints.faultStarted': 'Fault started {date}',
  'complaints.hideMessage': 'Hide message',
  'complaints.reopenMessage': 'Reopen message',
  'complaints.delete': 'Delete',
  'complaints.updateError':
    'We couldn\u2019t update this complaint. Please try again.',
  'complaints.deleteError':
    'We couldn\u2019t delete this complaint. Please try again.',
  'complaints.deleteTitle': 'Delete this complaint?',
  'complaints.deleteBody':
    '{fault} and its saved message will be removed from this purchase\u2019s history. This can\u2019t be undone.',
  'complaints.deleteConfirm': 'Delete complaint',
  'complaints.deleting': 'Deleting\u2026',

  'actions.copy': 'Copy message',
  'actions.whatsapp': 'Open in WhatsApp',
  'actions.email': 'Open in email',
  'actions.copied': 'Complaint message copied.',
  'actions.copyError':
    'Could not copy the message. Select the text and copy it manually.',
  'actions.reminder':
    'Remember to attach your bill yourself before sending.',

  'state.loading': 'Opening your ledger\u2026',
  'state.loadingAria': 'Loading your ledger\u2026',
  'state.errorEyebrow': 'Local storage trouble',
  'state.errorTitle': 'We couldn\u2019t open your ledger.',
  'state.errorBody':
    '{message} Your saved data has not been changed. Private browsing or blocked site storage can cause this.',
  'state.retry': 'Try again',
  'state.notFoundEyebrow': 'Not in the ledger',
  'state.notFound404': '404 · Off the page',
  'state.notFoundTitle': 'This page isn\u2019t part of the ledger.',
  'state.notFoundBody':
    'The address may be mistyped. Head back to your purchases and pick up where you left off.',
  'state.backToLedger': 'Back to the ledger',
  'state.addPurchase': 'Add a purchase',

  'bill.pdf': 'PDF document',
  'bill.heic': 'HEIC image',
  'bill.imageType': '{subtype} image',
  'bill.image': 'Image',
  'bill.openError':
    'We couldn\u2019t open this bill on this device. Try again after reloading.',
  'bill.attachedDocument': 'Attached document',
  'bill.openPdf': 'Open PDF',
  'bill.openPhotoAria': 'Open bill photo for {item} in a new tab',
  'bill.photoAlt': 'Bill for {item}',
  'bill.openFull': 'Open full size',
  'bill.attachedImage': 'Attached image',
  'bill.openFile': 'Open file',
  'bill.heicHint':
    'This image format can\u2019t be previewed in your browser. Open it in a new tab or in your device\u2019s photo app.',

  'backup.eyebrow': 'Backup & restore',
  'backup.title': 'Keep a copy of your ledger',
  'backup.lede':
    'Export everything \u2014 purchases, bill files and complaints \u2014 into one file. Import it into this or another browser.',
  'backup.exportTitle': 'Export backup',
  'backup.exportBody':
    'One JSON file with {purchases} and {complaints}, including bill files.',
  'backup.exportButton': 'Download backup file',
  'backup.exportedToast': 'Backup downloaded.',
  'backup.exportEmptyToast': 'Your ledger is empty. A backup file was still downloaded.',
  'backup.importTitle': 'Import a backup',
  'backup.importBody':
    'Choose a Pakka Bill backup file. We check the whole file before touching your saved data.',
  'backup.chooseFile': 'Choose backup file',
  'backup.validating': 'Checking file\u2026',
  'backup.fileSummary': '{file}: {purchases} and {complaints} found.',
  'backup.invalidTitle': 'This file can\u2019t be imported.',
  'backup.invalidJson': 'The file is not valid JSON, or it is damaged.',
  'backup.notBackup': 'This is not a Pakka Bill backup file.',
  'backup.unsupported':
    'This backup was made by a newer version of Pakka Bill.',
  'backup.invalidData':
    'The backup is incomplete or has invalid records. Your data was not changed.',
  'backup.readError': 'The file could not be read. Please try again.',
  'backup.chooseModeTitle': 'How should we import it?',
  'backup.chooseModeBody':
    'Merge keeps your current records and adds the backup. Replace clears this browser\u2019s ledger first.',
  'backup.mergeButton': 'Merge with my ledger',
  'backup.mergeHint':
    'Keeps existing records and adds the backup. Matching IDs are updated.',
  'backup.replaceButton': 'Replace my ledger',
  'backup.replaceHint':
    'Removes all current purchases, bills and complaints, then imports the backup.',
  'backup.replaceConfirmTitle': 'Replace everything in this browser?',
  'backup.replaceConfirmBody':
    'This removes all current purchases, bills and complaints in this browser, then imports {purchases} and {complaints} from the backup. This can\u2019t be undone.',
  'backup.replaceConfirm': 'Replace my ledger',
  'backup.keepData': 'Keep my data',
  'backup.importing': 'Importing\u2026',
  'backup.mergeDone': 'Backup merged into your ledger.',
  'backup.replaceDone': 'Backup replaced your ledger.',
  'backup.importError':
    'The import failed. Your existing data was not changed.',

  'sample.loaded':
    'Sample data added. It is marked as sample and can be removed anytime.',
  'sample.removed':
    'Sample data removed. Your own records are untouched.',
  'sample.loadError': 'Could not add the sample data. Please try again.',
  'sample.removeError': 'Could not remove the sample data. Please try again.',
  'sample.badge': 'Sample',
  'sample.name.covered': 'Sample — Wireless Headphones',
  'sample.name.ending': 'Sample — Mixer Grinder',
  'sample.name.expired': 'Sample — Electric Kettle',
  'sample.category': 'Sample',
  'sample.notes':
    'Sample entry for trying Pakka Bill. Safe to remove anytime.',
  'sample.complaintFault':
    'Sample complaint: the jar leaks from the bottom seal.',

  'ics.summary': 'Warranty ends: {item}',
  'ics.description': 'The warranty for {item} ends on {date}.',

  'db.openBlocked':
    'Pakka Bill could not open its local database because another tab is blocking it. Close the other Pakka Bill tabs and try again.',
  'db.openFailed': 'Pakka Bill could not open its local database.',
  'db.loadPurchases':
    'Pakka Bill could not load your purchases from local storage.',
  'db.loadPurchase':
    'Pakka Bill could not load that purchase from local storage.',
  'db.savePurchase':
    'Pakka Bill could not save the purchase to local storage.',
  'db.updatePurchase':
    'Pakka Bill could not update the purchase in local storage.',
  'db.purchaseNotFound': 'Purchase not found.',
  'db.deletePurchase':
    'Pakka Bill could not delete the purchase from local storage.',
  'db.loadComplaints':
    'Pakka Bill could not load your complaints from local storage.',
  'db.loadPurchaseComplaints':
    'Pakka Bill could not load complaints for this purchase from local storage.',
  'db.saveComplaint':
    'Pakka Bill could not save the complaint to local storage.',
  'db.updateComplaint':
    'Pakka Bill could not update the complaint in local storage.',
  'db.complaintNotFound': 'Complaint not found.',
  'db.deleteComplaint':
    'Pakka Bill could not delete the complaint from local storage.',
  'db.restoreBackup':
    'Pakka Bill could not restore the backup to local storage.',
  'db.removeSamples':
    'Pakka Bill could not remove the sample data from local storage.',
} as const;

export type MessageKey = keyof typeof en;

const hi: Record<MessageKey, string> = {
  'app.title': 'पक्का बिल — हर बिल, एक वादा निभाया',
  'app.skip': 'मुख्य सामग्री पर जाएँ',
  'app.brandAria': 'पक्का बिल, बहीखाते पर वापस जाएँ',
  'app.brandName': 'पक्का बिल',
  'app.brandTag': 'वारंटी बहीखाता',
  'app.mainAria': 'पक्का बिल',
  'app.addPurchase': 'खरीद जोड़ें',
  'app.backToPurchase': 'खरीद पर वापस',
  'app.backToLedger': 'बहीखाते पर वापस',
  'app.language': 'भाषा',
  'app.footerPrivacy': 'आपके बिल इसी ब्राउज़र और इसी डिवाइस में रहते हैं।',
  'app.footerNote': 'पक्का बिल · हर बिल, एक वादा निभाया।',
  'app.dismissToast': 'सूचना बंद करें',
  'app.toastAdded': 'खरीद बहीखाते में जुड़ गई।',
  'app.toastSaved': 'बदलाव बहीखाते में सहेज दिए गए।',
  'app.toastRemoved': 'खरीद बहीखाते से हट गई।',
  'app.toastComplaintSaved': 'शिकायत इस सामान के इतिहास में सहेज दी गई।',
  'app.toastComplaintStatus': 'शिकायत {status} कर दी गई।',
  'app.toastComplaintDeleted': 'शिकायत इस सामान के इतिहास से हट गई।',
  'app.loadError': 'पक्का बिल आपकी खरीद स्थानीय स्टोरेज से लोड नहीं कर सका।',
  'app.notFoundTitle': 'यह खरीद आपके बहीखाते में नहीं है।',
  'app.notFoundBody':
    'हो सकता है यह हटा दी गई हो, या यह लिंक किसी दूसरे ब्राउज़र का हो। आपकी सहेजी खरीद अभी भी होम स्क्रीन पर हैं।',
  'app.notFoundBrokenBody':
    'हो सकता है यह हटा दी गई हो, या यह लिंक किसी दूसरे ब्राउज़र का हो। शिकायत शुरू करने के लिए अपनी सहेजी खरीद में से कोई दूसरा सामान चुनें।',
  'app.backupLink': 'बैकअप और बहाली',

  'status.covered': 'कवर',
  'status.endingSoon': 'जल्द समाप्त',
  'status.expired': 'समाप्त',
  'status.detail.expiresToday': 'आज समाप्त',
  'status.detail.oneDayLeft': '1 दिन बाकी',
  'status.detail.daysLeft': '{days} दिन बाकी',
  'status.detail.endedYesterday': 'कल समाप्त हुई',
  'status.detail.endedDaysAgo': '{days} दिन पहले समाप्त हुई',
  'status.timelineAria': 'वारंटी अवधि का {progress}% बीत चुका है',
  'status.coveredThrough': 'कवर यहाँ तक',
  'status.coveredUntil': 'कवर इस तारीख तक',
  'status.warrantyEnded': 'वारंटी समाप्त',
  'status.bought': 'खरीदा',

  'filter.all': 'सभी',
  'filter.group': 'वारंटी स्थिति से छाँटें',

  'home.eyebrow': 'आपका वारंटी बहीखाता',
  'home.titleLine1': 'हर बिल,',
  'home.titleEm': 'एक वादा',
  'home.titleLine2': 'निभाया।',
  'home.lede':
    'बिल रखें, तारीख याद रखें, और जानें कि हर खरीद का कवर कब खत्म होता है।',
  'home.privacy': 'इसी ब्राउज़र में निजी तौर पर सहेजा गया। कोई खाता नहीं, कोई क्लाउड नहीं।',
  'home.somethingBroke': 'कुछ टूट गया',
  'home.watchLabel': 'वारंटी नज़र',
  'home.onDevice': 'इसी डिवाइस पर',
  'home.cleanHeadline': 'साफ़ बहीखाता,',
  'home.cleanHeadlineEm': 'जब आप तैयार हों।',
  'home.cleanSub':
    'एक खरीद और उसकी वारंटी अवधि जोड़ें। हम अंतिम तारीख पर नज़र रखेंगे।',
  'home.watchCovered': '{total} में से {active} खरीद अभी भी कवर हैं।',
  'home.watchCoveredOne': '1 खरीद अभी भी कवर है।',
  'home.watchEndedOne': 'वारंटी समाप्त हो गई है।',
  'home.watchEndedAll': 'सभी {total} वारंटियाँ समाप्त हो गई हैं।',
  'home.watchLegendAria': 'वारंटी स्थिति के अनुसार खरीद',
  'home.totalLogged': 'कुल दर्ज',
  'home.addFirst': 'पहली खरीद जोड़ें',
  'home.addPurchase': 'खरीद जोड़ें',
  'home.emptyTitle': 'अभी बहीखाते में कोई बिल नहीं है।',
  'home.emptyBody':
    'अपनी पहली खरीद और उसकी वारंटी अवधि जोड़ें, हम कवर खत्म होने की तारीख याद रखेंगे।',
  'home.loadSample': 'नमूना डेटा लोड करें',
  'home.sampleNote':
    'नमूना प्रविष्टियाँ चिह्नित हैं और कभी भी हटाई जा सकती हैं।',
  'home.sampleBanner': 'इस बहीखाते में नमूना प्रविष्टियाँ शामिल हैं।',
  'home.removeSamples': 'नमूना डेटा हटाएँ',
  'home.ledgerEyebrow': 'बहीखाता',
  'home.ledgerTitle': 'आपकी खरीद',
  'home.sortNote': 'पहले अभी कवर, फिर हाल में समाप्त',
  'home.searchLabel': 'खरीद खोजें',
  'home.searchPlaceholder': 'सामान, ब्रांड, दुकान या सीरियल खोजें',
  'home.clearSearch': 'खोज साफ़ करें',
  'home.metaEmpty': 'आपका बहीखाता खाली है',
  'home.metaShowing': '{total} में से {visible} दिख रही हैं',
  'home.metaAll': '{count} · पहले अभी कवर, फिर हाल में समाप्त',
  'home.purchaseOne': '1 खरीद',
  'home.purchaseMany': '{count} खरीद',
  'home.emptySearchTitle': 'दिखाने के लिए कोई खरीद नहीं',
  'home.emptyFilterTitle': 'अभी {status} खरीद नहीं हैं',
  'home.emptySearchMatch': '\u201C{query}\u201D के लिए कोई परिणाम नहीं',
  'home.emptySearchBody':
    'कोई दूसरी खोज आज़माएँ, या फ़िल्टर हटाकर पूरा बहीखाता फिर देखें।',
  'home.clearFilters': 'खोज और फ़िल्टर हटाएँ',

  'card.categoryFallback': 'खरीद',
  'card.boughtOn': '{date} को खरीदा',
  'card.editAria': '{name} संपादित करें',
  'card.editTitle': 'खरीद संपादित करें',
  'card.complaintInProgress': 'शिकायत प्रगति में',
  'card.openComplaint': 'खुली शिकायत',
  'card.complaintInProgressTitle': 'इस सामान की शिकायत प्रगति में है',
  'card.openComplaintTitle': 'इस सामान की एक खुली शिकायत है',
  'card.viewDetails': 'विवरण देखें',
  'card.sampleBadge': 'नमूना',

  'detail.record': 'खरीद रिकॉर्ड',
  'detail.somethingBroke': 'कुछ टूट गया',
  'detail.edit': 'खरीद संपादित करें',
  'detail.kickerFallback': 'खरीद',
  'detail.boughtAtPrefix': '{shop} से ',
  'detail.boughtOnPrefix': '',
  'detail.boughtSuffix': ' को खरीदा',
  'detail.purchaseDate': 'खरीद की तारीख',
  'detail.price': 'कीमत',
  'detail.category': 'श्रेणी',
  'detail.brand': 'ब्रांड',
  'detail.shop': 'दुकान',
  'detail.warrantyLength': 'वारंटी अवधि',
  'detail.serialNumber': 'सीरियल नंबर',
  'detail.supportContact': 'सहायता संपर्क',
  'detail.notes': 'नोट्स',
  'detail.purchaseDetails': 'खरीद विवरण',
  'detail.timelineNote':
    'वारंटी अवधि का {progress}% बीत चुका है। कवर अंतिम तारीख तक मान्य है।',
  'detail.theBill': 'बिल',
  'detail.savedOnDevice': 'इसी डिवाइस पर सहेजा गया',
  'detail.noBill': 'अभी कोई बिल नहीं जुड़ा है।',
  'detail.noBillBody':
    'जब भी हो, फ़ोटो या PDF जोड़ें ताकि सबूत खरीद के साथ रहे।',
  'detail.addBill': 'बिल जोड़ें',
  'detail.removeTitle': 'यह रिकॉर्ड हटाएँ',
  'detail.removeBody':
    'हटाने पर खरीद, उसका जुड़ा बिल और शिकायत इतिहास इस ब्राउज़र से चले जाएँगे। इसे वापस नहीं लाया जा सकता।',
  'detail.deleteButton': 'खरीद हटाएँ',
  'detail.deleteError': 'हम यह खरीद नहीं हटा सके। कृपया फिर कोशिश करें।',
  'detail.addReminder': 'कैलेंडर रिमाइंडर जोड़ें',
  'detail.reminderAria': '{name} के लिए कैलेंडर रिमाइंडर डाउनलोड करें',

  'dialog.deletePurchaseTitle': 'यह खरीद हटाएँ?',
  'dialog.deletePurchaseBody':
    '{item} और उसका जुड़ा बिल व शिकायत इतिहास इस ब्राउज़र से हट जाएँगे। इसे वापस नहीं लाया जा सकता।',
  'dialog.deletePurchaseConfirm': 'खरीद हटाएँ',
  'dialog.deleting': 'हटाया जा रहा है\u2026',
  'dialog.keepIt': 'रहने दें',

  'form.eyebrowEdit': 'प्रविष्टि संपादित करें',
  'form.eyebrowNew': 'नई प्रविष्टि',
  'form.titleEdit': 'यह खरीद संपादित करें',
  'form.titleNew': 'खरीद जोड़ें',
  'form.ledeEdit':
    'विवरण बदलें या बिल बदलें। सब कुछ इसी डिवाइस पर रहता है।',
  'form.ledeNew':
    'सिर्फ़ सामान का नाम, खरीद की तारीख और वारंटी अवधि ज़रूरी हैं। बाकी जानकारी जब पास हो तब जोड़ें।',
  'form.errorTitle': 'हम यह खरीद सहेज नहीं सके।',
  'form.errorFallback':
    'सहेजते समय कुछ गड़बड़ हो गई। कृपया फिर कोशिश करें।',
  'form.sectionPurchase': 'खरीद',
  'form.sectionPurchaseSub': 'आपने क्या खरीदा और कहाँ से खरीदा?',
  'form.sectionWarranty': 'वारंटी',
  'form.sectionWarrantySub':
    'हम खरीद की तारीख में कैलेंडर महीने जोड़ते हैं और छोटे महीनों में आख़िरी दिन तक सीमित करते हैं।',
  'form.sectionBill': 'बिल',
  'form.sectionBillSub':
    'सबूत खरीद के साथ रखें। फ़ाइल सिर्फ़ इसी ब्राउज़र में सहेजी जाती है।',
  'form.itemName': 'सामान का नाम',
  'form.itemNamePlaceholder': 'जैसे Sony WH-1000XM5 हेडफ़ोन',
  'form.category': 'श्रेणी',
  'form.categoryPlaceholder': 'जैसे इलेक्ट्रॉनिक्स',
  'form.brand': 'ब्रांड',
  'form.brandPlaceholder': 'जैसे Sony',
  'form.shop': 'दुकान',
  'form.shopPlaceholder': 'जैसे क्रोमा, बेंगलुरु',
  'form.purchaseDate': 'खरीद की तारीख',
  'form.price': 'कीमत (₹)',
  'form.warrantyMonths': 'वारंटी अवधि (महीने)',
  'form.quickAria': 'त्वरित वारंटी अवधि',
  'form.monthsShort': '{months} माह',
  'form.previewEmpty':
    'कवर कब खत्म होगा, यह देखने के लिए खरीद की तारीख और वारंटी अवधि चुनें।',
  'form.serialNumber': 'सीरियल नंबर',
  'form.serialPlaceholder': 'जैसे SN-4821-A7',
  'form.supportContact': 'सहायता फ़ोन या ईमेल',
  'form.supportPlaceholder': 'जैसे 1800 123 4567 या care@brand.in',
  'form.notes': 'नोट्स',
  'form.notesPlaceholder':
    'वापसी अवधि, बदलाव विवरण, मरम्मत इतिहास\u2026',
  'form.uploadPrompt': 'बिल यहाँ छोड़ें, या ',
  'form.uploadBrowse': 'फ़ाइल चुनें',
  'form.uploadHint': 'JPG, PNG, WebP, GIF, HEIC या PDF · 12 MB तक',
  'form.replace': 'बदलें',
  'form.remove': 'हटाएँ',
  'form.cancel': 'रद्द करें',
  'form.saving': 'सहेजा जा रहा है\u2026',
  'form.saveChanges': 'बदलाव सहेजें',
  'form.savePurchase': 'खरीद सहेजें',
  'form.billAttachError': 'वह फ़ाइल नहीं जुड़ सकी। कृपया दूसरी चुनें।',

  'category.electronics': 'इलेक्ट्रॉनिक्स',
  'category.mobile': 'मोबाइल और टैबलेट',
  'category.appliance': 'उपकरण',
  'category.kitchen': 'रसोई',
  'category.furniture': 'फ़र्निचर',
  'category.fashion': 'फ़ैशन',
  'category.vehicle': 'वाहन',
  'category.fitness': 'फ़िटनेस',
  'category.other': 'अन्य',

  'valid.itemNameRequired': 'इस खरीद को एक नाम दें।',
  'valid.itemNameMax': 'सामान का नाम {max} अक्षरों या कम तक रखें।',
  'valid.optionalMax': '{field} को {max} अक्षरों या कम तक रखें।',
  'valid.field.category': 'श्रेणी',
  'valid.field.brand': 'ब्रांड',
  'valid.field.shop': 'दुकान',
  'valid.field.serialNumber': 'सीरियल नंबर',
  'valid.field.supportContact': 'सहायता संपर्क',
  'valid.field.notes': 'नोट्स',
  'valid.purchaseDateRequired': 'खरीद की तारीख चुनें।',
  'valid.purchaseDateInvalid': 'मान्य खरीद तारीख दर्ज करें।',
  'valid.priceInvalid':
    'रुपयों में मान्य कीमत दर्ज करें, जैसे 24999 या 24999.50।',
  'valid.priceTooLarge': 'यह कीमत बहुत बड़ी लगती है।',
  'valid.warrantyRequired': 'वारंटी अवधि महीनों में दर्ज करें।',
  'valid.warrantyWhole': 'महीनों की पूर्ण संख्या लिखें, जैसे 6 या 12।',
  'valid.warrantyMin': 'वारंटी अवधि कम से कम 1 महीना होनी चाहिए।',
  'valid.warrantyMax': 'वारंटी अवधि {max} महीनों या कम तक रखें।',
  'valid.faultRequired': 'खराबी शुरू होने की तारीख चुनें।',
  'valid.faultInvalid': 'खराबी शुरू होने की मान्य तारीख दर्ज करें।',
  'valid.faultBeforePurchase':
    'खराबी की तारीख खरीद की तारीख से पहले नहीं हो सकती।',
  'valid.faultFuture': 'खराबी की तारीख भविष्य में नहीं हो सकती।',

  'media.unsupported':
    'कृपया कोई छवि (JPG, PNG, WebP, GIF, HEIC) या PDF चुनें।',
  'media.empty': 'वह फ़ाइल खाली है। कृपया दूसरा बिल चुनें।',
  'media.tooLarge':
    'वह बिल 12 MB से बड़ा है। कृपया छोटी फ़ाइल चुनें।',

  'fault.required': 'खराबी शुरू होने की तारीख चुनें।',
  'fault.invalid': 'खराबी शुरू होने की मान्य तारीख दर्ज करें।',
  'fault.beforePurchase': 'खराबी की तारीख खरीद की तारीख से पहले नहीं हो सकती।',
  'fault.future': 'खराबी की तारीख भविष्य में नहीं हो सकती।',

  'broken.eyebrow': 'कुछ टूट गया',
  'broken.title': 'कुछ टूट गया',
  'broken.titleAlt': 'बताइए क्या गड़बड़ हुई',
  'broken.emptyLede':
    'पहले खरीद सहेजें, फिर आप गड़बड़ दर्ज कर शिकायत का संदेश बना सकते हैं।',
  'broken.emptyTitle': 'अभी शिकायत के लिए कोई खरीद नहीं है।',
  'broken.emptyBody':
    'शिकायत शुरू करने के लिए सामान और उसकी वारंटी अवधि जोड़ें।',
  'broken.lede':
    'सामान चुनें, खराबी बताएँ और देखें कि आज कवर है या नहीं। हम उसे संपादन योग्य संदेश में बदल देंगे।',
  'broken.saveErrorTitle': 'हम यह शिकायत सहेज नहीं सके।',
  'broken.saveErrorFallback':
    'शिकायत सहेजते समय कुछ गड़बड़ हो गई। कृपया फिर कोशिश करें।',
  'broken.sectionFault': 'खराबी',
  'broken.sectionFaultSub':
    'कौन-सा सामान खराब हुआ, क्या हुआ और कब से शुरू हुआ?',
  'broken.item': 'सामान',
  'broken.bought': '{date} को खरीदा',
  'broken.changeItem': 'सामान बदलें',
  'broken.chooseItem': 'सामान चुनें',
  'broken.itemRequired': 'टूटा हुआ सामान चुनें।',
  'broken.whatWrong': 'क्या खराबी है?',
  'broken.faultPlaceholder':
    'जैसे स्क्रीन झिलमिलाती है और अपने आप बंद हो जाती है।',
  'broken.faultRequired': 'सामान में क्या खराबी है, बताएँ।',
  'broken.faultMax':
    'खराबी का विवरण {max} अक्षरों या कम तक रखें।',
  'broken.whenStarted': 'खराबी कब शुरू हुई?',
  'broken.dateHint':
    'यह भविष्य में या खरीद की तारीख ({date}) से पहले नहीं हो सकती।',
  'broken.chooseItemFirst': 'पहले सामान चुनें।',
  'broken.sectionCoverage': 'आज का कवर',
  'broken.sectionCoverageSub':
    'वारंटी अभी इस सामान को कवर करती है या नहीं।',
  'broken.coveredToday': 'आज कवर है',
  'broken.notCoveredToday': 'आज कवर नहीं है',
  'broken.endingSoonNote': 'जल्द समाप्त, पर आज कवर है',
  'broken.daysLeft': 'बाकी दिन',
  'broken.startedWhileCovered':
    'खराबी {start} को शुरू हुई थी, जब सामान कवर में था। इसके बाद वारंटी {end} को समाप्त हो गई।',
  'broken.sectionMessage': 'आपका संदेश',
  'broken.sectionMessageSub':
    'भेजने से पहले मसौदा संपादित करें। कुछ भी अपने आप नहीं भेजा जाता।',
  'broken.messageLanguage': 'संदेश की भाषा',
  'broken.messageLabel': 'शिकायत संदेश',
  'broken.messagePlaceholder':
    'संदेश बनाने के लिए खराबी बताएँ और शुरू होने की तारीख चुनें।',
  'broken.messagePlaceholderNoItem':
    'संदेश बनाने के लिए पहले सामान चुनें।',
  'broken.messageRequired':
    'इस शिकायत के साथ सहेजने के लिए संदेश जोड़ें।',
  'broken.messageEditedHint':
    'आपने यह संदेश संपादित किया है। भाषा बदलने पर आपके बदलाव बदलने से पहले पूछा जाएगा।',
  'broken.messageAutoHint':
    'यह मसौदा सहेजी गई खरीद जानकारी से बनता है और खराबी भरते ही अपडेट होता है।',
  'broken.cancel': 'रद्द करें',
  'broken.saving': 'सहेजा जा रहा है\u2026',
  'broken.save': 'शिकायत सहेजें',
  'broken.replaceTitle': 'संपादित संदेश बदलें?',
  'broken.replaceDesc':
    'संदेश को {language} में बदलने पर आपके बदलाव मिटकर नया मसौदा आ जाएगा। आपके बदलाव खो जाएँगे।',
  'broken.keepEdits': 'मेरे बदलाव रखें',
  'broken.switchTo': '{language} में बदलें',

  'complaints.title': 'शिकायतें',
  'complaints.noneLogged': 'कोई दर्ज नहीं',
  'complaints.countOne': '1 शिकायत',
  'complaints.countMany': '{count} शिकायतें',
  'complaints.emptyTitle': 'अभी कोई शिकायत दर्ज नहीं है।',
  'complaints.emptyBody':
    'अगर कुछ टूट जाए, तो खराबी बताएँ और संदेश व स्थिति यहीं खरीद के साथ रखें।',
  'complaints.somethingBroke': 'कुछ टूट गया',
  'complaints.statusLabel': 'स्थिति',
  'complaints.status.open': 'खुली',
  'complaints.status.inProgress': 'प्रगति में',
  'complaints.status.resolved': 'हल हो गई',
  'complaints.faultStarted': 'खराबी {date} से शुरू',
  'complaints.hideMessage': 'संदेश छिपाएँ',
  'complaints.reopenMessage': 'संदेश फिर दिखाएँ',
  'complaints.delete': 'हटाएँ',
  'complaints.updateError':
    'हम यह शिकायत अपडेट नहीं कर सके। कृपया फिर कोशिश करें।',
  'complaints.deleteError':
    'हम यह शिकायत हटा नहीं सके। कृपया फिर कोशिश करें।',
  'complaints.deleteTitle': 'यह शिकायत हटाएँ?',
  'complaints.deleteBody':
    '{fault} और उसका सहेजा संदेश इस खरीद के इतिहास से हट जाएगा। इसे वापस नहीं लाया जा सकता।',
  'complaints.deleteConfirm': 'शिकायत हटाएँ',
  'complaints.deleting': 'हटाया जा रहा है\u2026',

  'actions.copy': 'संदेश कॉपी करें',
  'actions.whatsapp': 'व्हाट्सऐप में खोलें',
  'actions.email': 'ईमेल में खोलें',
  'actions.copied': 'शिकायत का संदेश कॉपी हो गया।',
  'actions.copyError':
    'संदेश कॉपी नहीं हो सका। टेक्स्ट चुनकर खुद कॉपी करें।',
  'actions.reminder':
    'भेजने से पहले बिल की फ़ोटो या PDF खुद अटैच करना याद रखें।',

  'state.loading': 'आपका बहीखाता खुल रहा है\u2026',
  'state.loadingAria': 'आपका बहीखाता लोड हो रहा है\u2026',
  'state.errorEyebrow': 'स्थानीय स्टोरेज में दिक्कत',
  'state.errorTitle': 'हम आपका बहीखाता नहीं खोल सके।',
  'state.errorBody':
    '{message} आपका सहेजा डेटा नहीं बदला गया है। प्राइवेट ब्राउज़िंग या रोका गया साइट स्टोरेज इसकी वजह हो सकता है।',
  'state.retry': 'फिर कोशिश करें',
  'state.notFoundEyebrow': 'बहीखाते में नहीं',
  'state.notFound404': '404 · पेज मौजूद नहीं',
  'state.notFoundTitle': 'यह पेज बहीखाते का हिस्सा नहीं है।',
  'state.notFoundBody':
    'पता शायद गलत लिखा है। अपनी खरीद पर लौटकर वहीं से शुरू करें।',
  'state.backToLedger': 'बहीखाते पर वापस',
  'state.addPurchase': 'खरीद जोड़ें',

  'bill.pdf': 'PDF दस्तावेज़',
  'bill.heic': 'HEIC छवि',
  'bill.imageType': '{subtype} छवि',
  'bill.image': 'छवि',
  'bill.openError':
    'हम इस डिवाइस पर यह बिल नहीं खोल सके। रीलोड करके फिर कोशिश करें।',
  'bill.attachedDocument': 'जुड़ा दस्तावेज़',
  'bill.openPdf': 'PDF खोलें',
  'bill.openPhotoAria': '{item} का बिल फ़ोटो नई टैब में खोलें',
  'bill.photoAlt': '{item} का बिल',
  'bill.openFull': 'पूरा आकार खोलें',
  'bill.attachedImage': 'जुड़ी छवि',
  'bill.openFile': 'फ़ाइल खोलें',
  'bill.heicHint':
    'यह छवि फ़ॉर्मैट ब्राउज़र में नहीं दिखता। इसे नई टैब में या डिवाइस के फ़ोटो ऐप में खोलें।',

  'backup.eyebrow': 'बैकअप और बहाली',
  'backup.title': 'अपने बहीखाते की प्रति रखें',
  'backup.lede':
    'सब कुछ — खरीद, बिल फ़ाइलें और शिकायतें — एक फ़ाइल में निर्यात करें। इसे इसी या किसी दूसरे ब्राउज़र में आयात करें।',
  'backup.exportTitle': 'बैकअप निर्यात करें',
  'backup.exportBody':
    '{purchases} और {complaints} वाली एक JSON फ़ाइल, बिल फ़ाइलों सहित।',
  'backup.exportButton': 'बैकअप फ़ाइल डाउनलोड करें',
  'backup.exportedToast': 'बैकअप डाउनलोड हो गया।',
  'backup.exportEmptyToast': 'आपका बहीखाता खाली है। बैकअप फ़ाइल फिर भी डाउनलोड हो गई।',
  'backup.importTitle': 'बैकअप आयात करें',
  'backup.importBody':
    'पक्का बिल की बैकअप फ़ाइल चुनें। आपका सहेजा डेटा बदलने से पहले हम पूरी फ़ाइल जाँचते हैं।',
  'backup.chooseFile': 'बैकअप फ़ाइल चुनें',
  'backup.validating': 'फ़ाइल जाँची जा रही है\u2026',
  'backup.fileSummary': '{file}: {purchases} और {complaints} मिली।',
  'backup.invalidTitle': 'यह फ़ाइल आयात नहीं हो सकती।',
  'backup.invalidJson': 'फ़ाइल मान्य JSON नहीं है या खराब हो गई है।',
  'backup.notBackup': 'यह पक्का बिल की बैकअप फ़ाइल नहीं है।',
  'backup.unsupported':
    'यह बैकअप पक्का बिल के नए संस्करण का बना है।',
  'backup.invalidData':
    'बैकअप अधूरा है या उसमें गलत रिकॉर्ड हैं। आपका डेटा नहीं बदला गया।',
  'backup.readError': 'फ़ाइल पढ़ी नहीं जा सकी। कृपया फिर कोशिश करें।',
  'backup.chooseModeTitle': 'इसे कैसे आयात करें?',
  'backup.chooseModeBody':
    'मिलाने पर मौजूदा रिकॉर्ड रहते हैं और बैकअप जुड़ता है। बदलने पर पहले इस ब्राउज़र का बहीखाता साफ़ होता है।',
  'backup.mergeButton': 'मेरे बहीखाते में मिलाएँ',
  'backup.mergeHint':
    'मौजूदा रिकॉर्ड रखता है और बैकअप जोड़ता है। एक जैसी ID अपडेट होती हैं।',
  'backup.replaceButton': 'मेरा बहीखाता बदलें',
  'backup.replaceHint':
    'सभी मौजूदा खरीद, बिल और शिकायतें हटाकर बैकअप आयात करता है।',
  'backup.replaceConfirmTitle': 'इस ब्राउज़र का सारा डेटा बदलें?',
  'backup.replaceConfirmBody':
    'इससे इस ब्राउज़र की सभी मौजूदा खरीद, बिल और शिकायतें हट जाएँगी, फिर बैकअप से {purchases} और {complaints} आयात होंगी। इसे वापस नहीं लाया जा सकता।',
  'backup.replaceConfirm': 'मेरा बहीखाता बदलें',
  'backup.keepData': 'मेरा डेटा रखें',
  'backup.importing': 'आयात हो रहा है\u2026',
  'backup.mergeDone': 'बैकअप बहीखाते में मिल गया।',
  'backup.replaceDone': 'बैकअप ने आपका बहीखाता बदल दिया।',
  'backup.importError':
    'आयात विफल रहा। आपका मौजूदा डेटा नहीं बदला गया।',

  'sample.loaded':
    'नमूना डेटा जोड़ा गया। यह नमूने के रूप में चिह्नित है और कभी भी हटाया जा सकता है।',
  'sample.removed':
    'नमूना डेटा हट गया। आपके अपने रिकॉर्ड वैसे ही हैं।',
  'sample.loadError': 'नमूना डेटा नहीं जोड़ा जा सका। कृपया फिर कोशिश करें।',
  'sample.removeError': 'नमूना डेटा नहीं हटाया जा सका। कृपया फिर कोशिश करें।',
  'sample.badge': 'नमूना',
  'sample.name.covered': 'नमूना — वायरलेस हेडफ़ोन',
  'sample.name.ending': 'नमूना — मिक्सर ग्राइंडर',
  'sample.name.expired': 'नमूना — इलेक्ट्रिक केतली',
  'sample.category': 'नमूना',
  'sample.notes':
    'पक्का बिल आज़माने के लिए नमूना प्रविष्टि। कभी भी हटाई जा सकती है।',
  'sample.complaintFault':
    'नमूना शिकायत: जार की नीचे से सील से पानी रिसता है।',

  'ics.summary': 'वारंटी समाप्त: {item}',
  'ics.description': '{item} की वारंटी {date} को समाप्त होती है।',

  'db.openBlocked':
    'पक्का बिल अपना स्थानीय डेटाबेस नहीं खोल सका क्योंकि कोई दूसरा टैब उसे रोक रहा है। दूसरे पक्का बिल टैब बंद करके फिर कोशिश करें।',
  'db.openFailed': 'पक्का बिल अपना स्थानीय डेटाबेस नहीं खोल सका।',
  'db.loadPurchases':
    'पक्का बिल आपकी खरीद स्थानीय स्टोरेज से लोड नहीं कर सका।',
  'db.loadPurchase':
    'पक्का बिल वह खरीद स्थानीय स्टोरेज से लोड नहीं कर सका।',
  'db.savePurchase':
    'पक्का बिल खरीद को स्थानीय स्टोरेज में सहेज नहीं सका।',
  'db.updatePurchase':
    'पक्का बिल खरीद को स्थानीय स्टोरेज में अपडेट नहीं कर सका।',
  'db.purchaseNotFound': 'खरीद नहीं मिली।',
  'db.deletePurchase':
    'पक्का बिल खरीद को स्थानीय स्टोरेज से हटा नहीं सका।',
  'db.loadComplaints':
    'पक्का बिल आपकी शिकायतें स्थानीय स्टोरेज से लोड नहीं कर सका।',
  'db.loadPurchaseComplaints':
    'पक्का बिल इस खरीद की शिकायतें स्थानीय स्टोरेज से लोड नहीं कर सका।',
  'db.saveComplaint':
    'पक्का बिल शिकायत को स्थानीय स्टोरेज में सहेज नहीं सका।',
  'db.updateComplaint':
    'पक्का बिल शिकायत को स्थानीय स्टोरेज में अपडेट नहीं कर सका।',
  'db.complaintNotFound': 'शिकायत नहीं मिली।',
  'db.deleteComplaint':
    'पक्का बिल शिकायत को स्थानीय स्टोरेज से हटा नहीं सका।',
  'db.restoreBackup':
    'पक्का बिल बैकअप को स्थानीय स्टोरेज में बहाल नहीं कर सका।',
  'db.removeSamples':
    'पक्का बिल नमूना डेटा को स्थानीय स्टोरेज से नहीं हटा सका।',
};

export const MESSAGES: Record<Language, Record<MessageKey, string>> = {
  en,
  hi,
};

export function translate(
  language: Language,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const template = MESSAGES[language][key] ?? MESSAGES.en[key] ?? key;
  if (!vars) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

export function createTranslator(language: Language) {
  return (key: MessageKey, vars?: Record<string, string | number>) =>
    translate(language, key, vars);
}
