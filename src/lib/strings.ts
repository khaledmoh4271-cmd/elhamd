/**
 * All user-facing Arabic strings in one place.
 * Import from here rather than hard-coding in components.
 */
export const strings = {
  // General
  currency: 'جنيه',
  unavailable: 'غير متوفر',
  loading: 'جاري التحميل…',
  notFound: 'الصفحة غير موجودة',
  backHome: 'العودة للرئيسية',

  // Home
  browseProducts: 'تصفح المنتجات',
  featuredProducts: 'منتجات مميزة',
  allCategories: 'تصفح الأقسام',
  features: [
    { icon: '🧹', title: 'منتجات أصلية', text: 'جميع المنتجات من مصادر موثوقة' },
    { icon: '🚚', title: 'توصيل سريع', text: 'نوصل لأقرب نقطة منك' },
    { icon: '💬', title: 'خدمة عملاء', text: 'تواصل معنا على واتساب في أي وقت' },
  ],

  // Catalog
  catalogTitle: 'المنتجات',
  searchPlaceholder: 'ابحث عن منتج…',
  sortLabel: 'الترتيب',
  sortOptions: {
    newest: 'الأحدث',
    'price-asc': 'السعر: من الأقل',
    'price-desc': 'السعر: من الأعلى',
  } as Record<string, string>,
  allCategories2: 'الكل',
  noProductsFound: 'لا توجد منتجات تطابق بحثك',
  noProductsHint: 'جرّب كلمة أخرى أو اختر قسماً مختلفاً',
  prevPage: 'السابق',
  nextPage: 'التالي',
  pageOf: (current: number, total: number) => `صفحة ${current} من ${total}`,

  // Product page
  categoryLabel: 'القسم',
  relatedProducts: 'منتجات مشابهة',
  whatsappAsk: 'اسأل عن المنتج على واتساب',
  productNotFound: 'المنتج غير موجود',
  productNotFoundHint: 'ربما تم حذف المنتج أو تغيير رابطه',
  backToProducts: 'العودة للمنتجات',
  available: 'متوفر',

  // Contact
  contactTitle: 'تواصل معنا',
  contactPhone: 'رقم الهاتف',
  contactWhatsapp: 'واتساب',
  contactAddress: 'العنوان',
  contactHours: 'مواعيد العمل',
  contactWhatsappBtn: 'تواصل عبر واتساب',

  // Not found (catalog/product)
  catalogNotFoundTitle: 'لا توجد نتائج',
  productNotFoundTitle: 'المنتج غير موجود',

  // ── Phase 3: Cart ─────────────────────────────────────────────
  addToCart: 'أضف للسلة',
  addedToCart: 'تمت الإضافة ✓',
  cartTitle: 'سلة التسوق',
  cartEmpty: 'السلة فارغة',
  cartEmptyHint: 'لم تضف أي منتجات بعد',
  cartGoShopping: 'تصفح المنتجات',
  cartTotal: 'الإجمالي',
  cartCheckout: 'إتمام الطلب',
  cartRemove: 'حذف',
  cartUnavailableWarning: 'هذا المنتج لم يعد متاحاً، يرجى حذفه قبل المتابعة',
  cartUnknownWarning: 'لم يعد هذا المنتج موجوداً، يرجى حذفه',
  cartBlockedHint: 'أزل المنتجات غير المتاحة أولاً',
  quantity: 'الكمية',

  // ── Phase 3: Checkout ──────────────────────────────────────────
  checkoutTitle: 'بيانات الطلب',
  checkoutOrderSummary: 'ملخص الطلب',
  checkoutCustomerName: 'الاسم',
  checkoutPhone: 'رقم الهاتف',
  checkoutAddress: 'العنوان',
  checkoutNotes: 'ملاحظات (اختياري)',
  checkoutSubmit: 'تأكيد الطلب',
  checkoutSubmitting: 'جاري الإرسال…',
  checkoutNamePlaceholder: 'الاسم الكامل',
  checkoutPhonePlaceholder: '010xxxxxxxx',
  checkoutAddressPlaceholder: 'الحي والشارع ورقم المبنى',
  checkoutNotesPlaceholder: 'أي ملاحظات إضافية للتوصيل',

  // ── Phase 3: Order confirmation ────────────────────────────────
  orderConfirmTitle: 'تم استلام طلبك!',
  orderConfirmSubtitle: 'طلبك في انتظار تأكيده من المحل عبر واتساب',
  orderConfirmNotice:
    'لم يتم تأكيد طلبك بعد — يرجى الضغط على الزر أدناه لإرسال الطلب عبر واتساب وإتمام التأكيد مع المحل.',
  orderCode: 'رقم الطلب',
  orderItems: 'المنتجات',
  orderSendWhatsapp: 'إرسال الطلب على واتساب',
  orderCustomerDetails: 'بيانات التوصيل',
  orderNotFound: 'الطلب غير موجود',
  orderNotFoundHint: 'تحقق من رابط الطلب',

  // ── Phase 3: API validation errors (Arabic) ────────────────────
  errCustomerNameRequired: 'الاسم مطلوب',
  errCustomerNameLength: 'الاسم يجب أن يكون بين 2 و 80 حرفاً',
  errPhoneRequired: 'رقم الهاتف مطلوب',
  errPhoneInvalid: 'رقم الهاتف غير صحيح (مثال: 01096481979)',
  errAddressRequired: 'العنوان مطلوب',
  errAddressLength: 'العنوان يجب أن يكون بين 8 و 300 حرف',
  errNotesLength: 'الملاحظات لا تتجاوز 500 حرف',
  errItemsRequired: 'يجب إضافة منتج واحد على الأقل',
  errItemsMax: 'الحد الأقصى 30 منتج',
  errItemsInvalid: 'بيانات المنتجات غير صحيحة',
  errProductUnavailable: (name: string) => `المنتج "${name}" غير متوفر حالياً`,
  errProductUnknown: (id: number) => `المنتج رقم ${id} غير موجود`,
  errQuantityInvalid: 'الكمية يجب أن تكون بين 1 و 20',
  errRateLimit: 'تم تجاوز الحد المسموح به. حاول مجدداً بعد قليل.',
  errServerError: 'حدث خطأ في الخادم، حاول مجدداً',

  // ── Phase 4A: Admin strings ────────────────────────────────────────────────
  // Setup / config errors
  adminSetupErrorTitle: 'خطأ في إعداد لوحة التحكم',
  adminSetupWeakPassword:
    'كلمة المرور في ملف .env قصيرة جداً أو تساوي القيمة الافتراضية. يرجى تعيين ADMIN_PASSWORD بقيمة قوية (12 حرفاً على الأقل).',
  adminSetupWeakSecret:
    'SESSION_SECRET في ملف .env قصير جداً أو يساوي القيمة الافتراضية. يرجى تعيين SESSION_SECRET بقيمة عشوائية لا تقل عن 32 حرفاً.',
  // Login page
  adminLoginTitle: 'تسجيل الدخول — الحمد',
  adminLoginHeading: 'لوحة تحكم الحمد',
  adminPasswordLabel: 'كلمة المرور',
  adminPasswordPlaceholder: 'أدخل كلمة المرور',
  adminLoginBtn: 'دخول',
  adminLoggingIn: 'جاري الدخول…',
  adminLoginWrong: 'كلمة المرور غير صحيحة',
  adminLoginRateLimit: 'تم تجاوز 5 محاولات خاطئة. انتظر 15 دقيقة وحاول مجدداً.',
  // Nav
  adminNavProducts: 'المنتجات',
  adminNavOrders: 'الطلبات',
  adminNavSite: 'الموقع',
  adminNavLogout: 'تسجيل الخروج',
  // Generic admin
  adminWelcomeHeading: 'مرحباً بك في لوحة التحكم',
  adminComingSoon: 'قريبًا',
  adminErrServer: 'حدث خطأ في الخادم، حاول مجدداً',
  adminErrNameRequired: 'الاسم مطلوب',
  adminErrNameLength: 'الاسم يجب أن يكون بين 2 و 120 حرفاً',
  adminErrSlugInvalid: 'الرابط يقبل أحرفاً إنجليزية صغيرة وأرقام وشرطات فقط (3-80 حرف)',
  adminErrSlugTaken: 'هذا الرابط مستخدم بالفعل',
  adminErrDescLength: 'الوصف لا يتجاوز 2000 حرف',
  adminErrPriceRequired: 'السعر مطلوب',
  adminErrPriceInvalid: 'السعر يجب أن يكون رقماً بين 0.01 و 100000.00 جنيه (مثال: 25.50)',
  adminErrCategoryRequired: 'القسم مطلوب',
  adminErrImageType: 'نوع الصورة غير مدعوم — يقبل JPEG أو PNG أو WebP فقط',
  adminErrImageSize: 'حجم الصورة يتجاوز 2 ميجابايت',
  adminErrImageTraversal: 'اسم الملف غير مسموح به',
  adminDeleteHasOrders:
    'لا يمكن حذف هذا المنتج لأنه مرتبط بطلبات سابقة. يمكنك إخفاؤه بدلاً من ذلك (اجعله غير متوفر).',

  // ── Admin product management UI ──────────────────────────────────────────────
  // Listing page
  adminAddProduct: 'إضافة منتج',
  adminEdit: 'تعديل',
  adminDelete: 'حذف',
  adminSearchPlaceholder: 'ابحث عن منتج…',
  adminSearch: 'بحث',
  adminSearchClear: 'مسح',
  adminNoProductsYet: 'لا توجد منتجات بعد',
  adminAddFirstProduct: 'أضف أول منتج',
  adminAvailable: 'متاح',
  adminUnavailable: 'غير متاح',
  adminFeatured: 'مميز',
  adminNotFeatured: 'غير مميز',
  // Create / edit pages
  adminNewProductTitle: 'إضافة منتج جديد',
  adminEditProductTitle: 'تعديل المنتج',
  adminBackToProducts: 'العودة للمنتجات',
  adminProductNotFound: 'المنتج غير موجود',
  // Form
  adminFieldName: 'اسم المنتج',
  adminFieldNamePlaceholder: 'مثال: منظف أرضيات 5 لتر',
  adminFieldSlug: 'الرابط (slug)',
  adminFieldSlugHint: 'اتركه فارغاً ليُنشأ تلقائياً. يقبل أحرفاً إنجليزية صغيرة وأرقام وشرطات فقط (3-80 حرف).',
  adminFieldDescription: 'الوصف',
  adminFieldDescriptionPlaceholder: 'وصف مختصر للمنتج',
  adminFieldPrice: 'السعر بالجنيه',
  adminFieldPricePlaceholder: 'مثال: 25.50',
  adminFieldPriceHint: 'أدخل السعر بالجنيه المصري (مثال: 25.50 = خمسة وعشرون جنيهاً وخمسون قرشاً).',
  adminFieldCategory: 'القسم',
  adminFieldCategoryPlaceholder: 'اختر قسماً',
  adminFieldImage: 'صورة المنتج',
  adminFieldImageHint: 'JPEG أو PNG أو WebP، بحد أقصى 2 ميجابايت',
  adminFieldIsAvailable: 'متاح للطلب',
  adminFieldIsFeatured: 'منتج مميز',
  adminImagePreview: 'معاينة الصورة',
  adminNoImage: 'لا توجد صورة',
  adminImageChoose: 'اختر صورة',
  adminImageChange: 'تغيير الصورة',
  adminImageRemove: 'إزالة الصورة الحالية',
  adminImageRestore: 'إعادة الصورة',
  adminSave: 'حفظ المنتج',
  adminSaving: 'جاري الحفظ…',
  adminCancel: 'إلغاء',
  adminProductCreated: 'تمت إضافة المنتج بنجاح',
  adminProductUpdated: 'تم حفظ التعديلات',
  // Delete dialog
  adminDeleteConfirmTitle: 'تأكيد الحذف',
  adminDeleteConfirm: (name: string) => `هل أنت متأكد من حذف المنتج "${name}"؟ لا يمكن التراجع عن هذا الإجراء.`,
  adminDeleteConfirmBtn: 'نعم، احذف',
  adminDeleting: 'جاري الحذف…',
  adminClose: 'إغلاق',
  // Errors
  adminErrCategoryNotFound: 'القسم المحدد غير موجود',
  adminErrUnauthorized: 'يجب تسجيل الدخول أولاً',
  adminErrForbidden: 'طلب غير مصرح به',
} as const
