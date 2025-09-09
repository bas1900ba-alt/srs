// نظام إدارة المعلمين
class TeachersManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadTeachers();
        this.updateStatistics();
    }

    // إعداد مستمعي الأحداث
    setupEventListeners() {
        // نموذج إضافة معلم
        const teacherForm = document.getElementById('teacherForm');
        if (teacherForm) {
            teacherForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addTeacher();
            });
        }

        // البحث والتصفية
        const searchInput = document.getElementById('searchTeachers');
        const filterSelect = document.getElementById('filterPosition');

        if (searchInput) {
            searchInput.addEventListener('input', () => this.filterTeachers());
        }

        if (filterSelect) {
            filterSelect.addEventListener('change', () => this.filterTeachers());
        }

        // التحقق من صلاحيات المستخدم وتعطيل الزر إذا لزم الأمر
        this.checkUserPermissions();
    }

    // التحقق من صلاحيات المستخدم
    checkUserPermissions() {
        const addButton = document.querySelector('#teacherForm button[type="submit"]');
        if (addButton) {
            if (!auth.currentUser) {
                addButton.disabled = true;
                addButton.textContent = 'يرجى تسجيل الدخول أولاً';
                addButton.style.opacity = '0.6';
            } else {
                addButton.disabled = false;
                addButton.textContent = 'إضافة المعلم';
                addButton.style.opacity = '1';
            }
        }
    }

    // إضافة معلم جديد
    addTeacher() {
        // التحقق من تسجيل الدخول
        if (!auth.currentUser) {
            app.showMessage('يرجى تسجيل الدخول أولاً لإضافة معلم', 'error');
            setTimeout(() => {
                window.location.href = '../login.html';
            }, 2000);
            return;
        }

        const teacherName = document.getElementById('teacherName').value.trim();
        const teacherId = document.getElementById('teacherId').value.trim();
        const teacherSpecialization = document.getElementById('teacherSpecialization').value.trim();
        const teacherPosition = document.getElementById('teacherPosition').value;
        const teacherPhone = document.getElementById('teacherPhone').value.trim();
        const teacherEmail = document.getElementById('teacherEmail').value.trim();
        const teacherJoinDate = document.getElementById('teacherJoinDate').value;
        const teacherQualification = document.getElementById('teacherQualification').value;
        const teacherNotes = document.getElementById('teacherNotes').value.trim();

        if (!teacherName || !teacherId || !teacherSpecialization || !teacherPosition) {
            app.showMessage('يرجى ملء جميع الحقول المطلوبة', 'error');
            return;
        }

        // التحقق من عدم تكرار الرقم الوظيفي
        const existingTeachers = app.loadData('schoolTeachers') || [];
        if (existingTeachers.find(t => t.teacherId === teacherId)) {
            app.showMessage('الرقم الوظيفي موجود بالفعل', 'error');
            return;
        }

        const teacher = {
            id: app.generateId(),
            teacherName: teacherName,
            teacherId: teacherId,
            teacherSpecialization: teacherSpecialization,
            teacherPosition: teacherPosition,
            teacherPhone: teacherPhone,
            teacherEmail: teacherEmail,
            teacherJoinDate: teacherJoinDate,
            teacherQualification: teacherQualification,
            teacherNotes: teacherNotes,
            createdAt: new Date().toISOString(),
            createdBy: auth.currentUser ? auth.currentUser.username : 'unknown'
        };

        // حفظ المعلم
        this.saveTeacher(teacher);

        // تحديث العرض
        this.addTeacherToTable(teacher);
        this.updateStatistics();

        // إعادة تعيين النموذج
        document.getElementById('teacherForm').reset();

        app.showMessage('تم إضافة المعلم بنجاح', 'success');
    }

    // حفظ المعلم في Local Storage
    saveTeacher(teacher) {
        const teachers = app.loadData('schoolTeachers') || [];
        teachers.push(teacher);
        app.saveData('schoolTeachers', teachers);
    }

    // تحميل جميع المعلمين
    loadTeachers() {
        const teachers = app.loadData('schoolTeachers') || [];
        const tableBody = document.getElementById('teachersTableBody');
        const noTeachersMessage = document.getElementById('noTeachersMessage');

        if (tableBody) {
            tableBody.innerHTML = '';

            if (teachers.length === 0) {
                if (noTeachersMessage) noTeachersMessage.style.display = 'block';
                return;
            }

            if (noTeachersMessage) noTeachersMessage.style.display = 'none';

            // ترتيب المعلمين حسب الاسم
            teachers.sort((a, b) => a.teacherName.localeCompare(b.teacherName));

            teachers.forEach(teacher => {
                this.addTeacherToTable(teacher);
            });
        }
    }

    // إضافة معلم إلى الجدول
    addTeacherToTable(teacher) {
        const tableBody = document.getElementById('teachersTableBody');
        if (!tableBody) return;

        const row = document.createElement('tr');
        row.setAttribute('data-teacher-id', teacher.id);

        row.innerHTML = `
            <td>${teacher.teacherName}</td>
            <td>${teacher.teacherId}</td>
            <td>${teacher.teacherSpecialization}</td>
            <td>${teacher.teacherPosition}</td>
            <td>${teacher.teacherPhone || '-'}</td>
            <td>
                <div class="d-flex gap-1">
                    <button class="action-icon view-icon" onclick="teachersManager.viewTeacher('${teacher.id}')" title="عرض">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="action-icon edit-icon" onclick="teachersManager.editTeacher('${teacher.id}')" title="تعديل">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="action-icon delete-icon" onclick="teachersManager.deleteTeacher('${teacher.id}')" title="حذف">
                        <i class="bi bi-trash"></i>
                    </button>
                    ${teacher.teacherPhone ? `
                        <button class="action-icon send-icon" onclick="teachersManager.sendWhatsAppMessage('${teacher.id}')" title="إرسال من قالب">
                            <i class="bi bi-send"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        `;

        tableBody.appendChild(row);
    }

    // عرض تفاصيل المعلم
    viewTeacher(teacherId) {
        const teachers = app.loadData('schoolTeachers') || [];
        const teacher = teachers.find(t => t.id === teacherId);

        if (teacher) {
            const detailsContent = document.getElementById('teacherDetailsContent');
            if (detailsContent) {
                detailsContent.innerHTML = `
                    <div class="row g-3">
                        <div class="col-md-6">
                            <strong>الاسم:</strong> ${teacher.teacherName}
                        </div>
                        <div class="col-md-6">
                            <strong>الرقم الوظيفي:</strong> ${teacher.teacherId}
                        </div>
                        <div class="col-md-6">
                            <strong>التخصص:</strong> ${teacher.teacherSpecialization}
                        </div>
                        <div class="col-md-6">
                            <strong>المنصب:</strong> ${teacher.teacherPosition}
                        </div>
                        <div class="col-md-6">
                            <strong>رقم الهاتف:</strong> ${teacher.teacherPhone || 'غير محدد'}
                        </div>
                        <div class="col-md-6">
                            <strong>البريد الإلكتروني:</strong> ${teacher.teacherEmail || 'غير محدد'}
                        </div>
                        <div class="col-md-6">
                            <strong>تاريخ التوظيف:</strong> ${teacher.teacherJoinDate ? app.formatDate(teacher.teacherJoinDate) : 'غير محدد'}
                        </div>
                        <div class="col-md-6">
                            <strong>المؤهل العلمي:</strong> ${teacher.teacherQualification || 'غير محدد'}
                        </div>
                        ${teacher.teacherNotes ? `
                            <div class="col-12">
                                <strong>ملاحظات:</strong>
                                <p class="mt-2">${teacher.teacherNotes}</p>
                            </div>
                        ` : ''}
                        <div class="col-12">
                            <hr>
                            <small class="text-muted">
                                تم إنشاء السجل: ${app.formatDate(teacher.createdAt)}
                                ${teacher.createdBy ? ` | بواسطة: ${teacher.createdBy}` : ''}
                            </small>
                        </div>
                    </div>
                `;

                const modal = new bootstrap.Modal(document.getElementById('teacherDetailsModal'));
                modal.show();
            }
        } else {
            app.showMessage('لم يتم العثور على المعلم', 'error');
        }
    }

    // تعديل معلم
    editTeacher(teacherId) {
        const teachers = app.loadData('schoolTeachers') || [];
        const teacher = teachers.find(t => t.id === teacherId);

        if (teacher) {
            // ملء النموذج
            document.getElementById('editTeacherId').value = teacher.id;
            document.getElementById('editTeacherName').value = teacher.teacherName;
            document.getElementById('editTeacherId').value = teacher.teacherId;
            document.getElementById('editTeacherSpecialization').value = teacher.teacherSpecialization;
            document.getElementById('editTeacherPosition').value = teacher.teacherPosition;
            document.getElementById('editTeacherPhone').value = teacher.teacherPhone || '';
            document.getElementById('editTeacherEmail').value = teacher.teacherEmail || '';
            document.getElementById('editTeacherJoinDate').value = teacher.teacherJoinDate || '';
            document.getElementById('editTeacherQualification').value = teacher.teacherQualification || '';
            document.getElementById('editTeacherNotes').value = teacher.teacherNotes || '';

            // عرض النافذة المنبثقة
            const modal = new bootstrap.Modal(document.getElementById('editTeacherModal'));
            modal.show();
        } else {
            app.showMessage('لم يتم العثور على المعلم', 'error');
        }
    }

    // حفظ التعديلات
    saveEditedTeacher() {
        const teacherId = document.getElementById('editTeacherId').value;
        const teacherName = document.getElementById('editTeacherName').value.trim();
        const teacherIdValue = document.getElementById('editTeacherId').value.trim();
        const teacherSpecialization = document.getElementById('editTeacherSpecialization').value.trim();
        const teacherPosition = document.getElementById('editTeacherPosition').value;
        const teacherPhone = document.getElementById('editTeacherPhone').value.trim();
        const teacherEmail = document.getElementById('editTeacherEmail').value.trim();
        const teacherJoinDate = document.getElementById('editTeacherJoinDate').value;
        const teacherQualification = document.getElementById('editTeacherQualification').value;
        const teacherNotes = document.getElementById('editTeacherNotes').value.trim();

        if (!teacherName || !teacherIdValue || !teacherSpecialization || !teacherPosition) {
            app.showMessage('يرجى ملء جميع الحقول المطلوبة', 'error');
            return;
        }

        const teachers = app.loadData('schoolTeachers') || [];
        const teacherIndex = teachers.findIndex(t => t.id === teacherId);

        if (teacherIndex !== -1) {
            // التحقق من عدم تكرار الرقم الوظيفي (مع استثناء المعلم الحالي)
            if (teachers.find(t => t.teacherId === teacherIdValue && t.id !== teacherId)) {
                app.showMessage('الرقم الوظيفي موجود بالفعل', 'error');
                return;
            }

            teachers[teacherIndex] = {
                ...teachers[teacherIndex],
                teacherName: teacherName,
                teacherId: teacherIdValue,
                teacherSpecialization: teacherSpecialization,
                teacherPosition: teacherPosition,
                teacherPhone: teacherPhone,
                teacherEmail: teacherEmail,
                teacherJoinDate: teacherJoinDate,
                teacherQualification: teacherQualification,
                teacherNotes: teacherNotes,
                updatedAt: new Date().toISOString(),
                updatedBy: auth.currentUser ? auth.currentUser.username : 'unknown'
            };

            app.saveData('schoolTeachers', teachers);

            // تحديث العرض
            this.loadTeachers();
            this.updateStatistics();

            // إغلاق النافذة المنبثقة
            const modal = bootstrap.Modal.getInstance(document.getElementById('editTeacherModal'));
            modal.hide();

            app.showMessage('تم حفظ التغييرات بنجاح', 'success');
        } else {
            app.showMessage('حدث خطأ في حفظ التغييرات', 'error');
        }
    }

    // حذف معلم
    deleteTeacher(teacherId) {
        if (confirm('هل أنت متأكد من حذف هذا المعلم؟ سيتم حذف جميع بياناته.')) {
            const teachers = app.loadData('schoolTeachers') || [];
            const updatedTeachers = teachers.filter(t => t.id !== teacherId);

            if (app.saveData('schoolTeachers', updatedTeachers)) {
                // إزالة الصف من الجدول
                const row = document.querySelector(`[data-teacher-id="${teacherId}"]`);
                if (row) {
                    row.remove();
                }

                this.updateStatistics();

                // التحقق من وجود معلمين
                if (updatedTeachers.length === 0) {
                    const noTeachersMessage = document.getElementById('noTeachersMessage');
                    if (noTeachersMessage) noTeachersMessage.style.display = 'block';
                }

                app.showMessage('تم حذف المعلم بنجاح', 'success');
            } else {
                app.showMessage('حدث خطأ في حذف المعلم', 'error');
            }
        }
    }

    // تصفية المعلمين
    filterTeachers() {
        const searchTerm = document.getElementById('searchTeachers').value.toLowerCase();
        const selectedPosition = document.getElementById('filterPosition').value;
        const rows = document.querySelectorAll('#teachersTableBody tr');

        rows.forEach(row => {
            const teacherName = row.cells[0].textContent.toLowerCase();
            const teacherId = row.cells[1].textContent.toLowerCase();
            const specialization = row.cells[2].textContent.toLowerCase();
            const position = row.cells[3].textContent;

            const matchesSearch = !searchTerm ||
                teacherName.includes(searchTerm) ||
                teacherId.includes(searchTerm) ||
                specialization.includes(searchTerm);

            const matchesPosition = !selectedPosition ||
                position === selectedPosition;

            row.style.display = (matchesSearch && matchesPosition) ? '' : 'none';
        });
    }

    // تحديث الإحصائيات
    updateStatistics() {
        const teachers = app.loadData('schoolTeachers') || [];

        // إجمالي المعلمين
        const totalTeachers = teachers.length;
        document.getElementById('totalTeachers').textContent = totalTeachers;

        // تصنيف المعلمين
        const teachersCount = teachers.filter(t => t.teacherPosition === 'معلم' || t.teacherPosition === 'معلم اول').length;
        const specialistsCount = teachers.filter(t => t.teacherPosition.includes('أخصائي')).length;
        const managementCount = teachers.filter(t =>
            t.teacherPosition === 'مديرة مدرسة' ||
            t.teacherPosition === 'مساعدة مديرة' ||
            t.teacherPosition === 'منسق شؤون مدرسية'
        ).length;

        document.getElementById('teachersCount').textContent = teachersCount;
        document.getElementById('specialistsCount').textContent = specialistsCount;
        document.getElementById('managementCount').textContent = managementCount;
    }


    // إرسال رسالة واتساب من قالب
    sendWhatsAppMessage(teacherId) {
        const teachers = app.loadData('schoolTeachers') || [];
        const teacher = teachers.find(t => t.id === teacherId);

        if (!teacher) return;

        if (!teacher.teacherPhone) {
            app.showMessage('لا يوجد رقم هاتف مسجل لهذا المعلم', 'error');
            return;
        }

        // فتح نافذة اختيار القالب
        this.showTemplateSelector(teacher);
    }

    // عرض نافذة اختيار القالب
    showTemplateSelector(teacher) {
        // إنشاء نافذة منبثقة لاختيار القالب
        const templates = this.getTeacherTemplates();
        const modalHtml = `
            <div class="modal fade" id="templateSelectorModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">اختر قالب الرسالة لـ ${teacher.teacherName}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row g-3">
                                ${templates.map((template, index) => `
                                    <div class="col-md-6">
                                        <div class="card h-100">
                                            <div class="card-body">
                                                <h6 class="card-title">${template.name}</h6>
                                                <p class="card-text small">${template.content}</p>
                                                <button class="btn btn-success btn-sm w-100" onclick="teachersManager.sendTemplateMessage('${teacher.id}', ${index})">
                                                    <i class="bi bi-send me-1"></i>
                                                    إرسال هذا القالب
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // إضافة النافذة المنبثقة إلى الصفحة
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // إظهار النافذة المنبثقة
        const modal = new bootstrap.Modal(document.getElementById('templateSelectorModal'));
        modal.show();

        // إزالة النافذة المنبثقة عند الإغلاق
        document.getElementById('templateSelectorModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('templateSelectorModal').remove();
        });
    }

    // الحصول على قوالب المعلمين
    getTeacherTemplates() {
        return [
            {
                name: 'إشعار بالاجتماع',
                content: 'عزيزي المعلم [اسم المعلم]، نود إبلاغكم بعقد اجتماع للمعلمين يوم [التاريخ] في [المكان] الساعة [الوقت].'
            },
            {
                name: 'تذكير بالمهام',
                content: 'عزيزي المعلم [اسم المعلم]، نذكركم بضرورة تسليم [المهمة] قبل تاريخ [التاريخ].'
            },
            {
                name: 'إشعار بالتدريب',
                content: 'عزيزي المعلم [اسم المعلم]، تم ترشيحكم للمشاركة في برنامج تدريبي بعنوان [عنوان البرنامج] يوم [التاريخ].'
            },
            {
                name: 'شكر وتقدير',
                content: 'عزيزي المعلم [اسم المعلم]، نشكركم على جهودكم المبذولة في [المجال] ونقدر مساهمتكم في نجاح المدرسة.'
            },
            {
                name: 'إشعار بالإجازة',
                content: 'عزيزي المعلم [اسم المعلم]، تمت الموافقة على طلب إجازتكم لمدة [عدد الأيام] يوماً بدءاً من [تاريخ البداية].'
            },
            {
                name: 'تذكير بالتقييم',
                content: 'عزيزي المعلم [اسم المعلم]، يرجى إكمال تقييم الطلاب للفصل [رقم الفصل] قبل نهاية الأسبوع.'
            }
        ];
    }

    // إرسال رسالة من قالب محدد
    sendTemplateMessage(teacherId, templateIndex) {
        const teachers = app.loadData('schoolTeachers') || [];
        const teacher = teachers.find(t => t.id === teacherId);

        if (!teacher) return;

        const templates = this.getTeacherTemplates();
        const template = templates[templateIndex];

        if (!template) return;

        // استبدال العناصر النائبة
        let message = template.content
            .replace('[اسم المعلم]', teacher.teacherName)
            .replace('[التخصص]', teacher.teacherSpecialization)
            .replace('[المنصب]', teacher.teacherPosition);

        // ترميز الرسالة للرابط
        const encodedMessage = encodeURIComponent(message);

        // إنشاء رابط واتساب
        const whatsappUrl = `https://wa.me/968${teacher.teacherPhone.replace(/^968/, '')}?text=${encodedMessage}`;

        // فتح واتساب
        window.open(whatsappUrl, '_blank');

        // إغلاق النافذة المنبثقة
        const modal = bootstrap.Modal.getInstance(document.getElementById('templateSelectorModal'));
        if (modal) {
            modal.hide();
        }

        app.showMessage('تم فتح واتساب مع الرسالة المعدة مسبقاً', 'success');
    }

    // تصدير بيانات المعلمين
    exportTeachers() {
        const teachers = app.loadData('schoolTeachers') || [];

        const exportData = {
            exportedAt: new Date().toISOString(),
            totalTeachers: teachers.length,
            teachers: teachers.map(t => ({
                teacherName: t.teacherName,
                teacherId: t.teacherId,
                teacherSpecialization: t.teacherSpecialization,
                teacherPosition: t.teacherPosition,
                teacherPhone: t.teacherPhone,
                teacherEmail: t.teacherEmail,
                teacherJoinDate: t.teacherJoinDate,
                teacherQualification: t.teacherQualification
            }))
        };

        app.exportData(exportData, `بيانات_المعلمين_${new Date().toISOString().split('T')[0]}.json`);
    }

    // البحث في المعلمين
    searchTeachers(query) {
        const teachers = app.loadData('schoolTeachers') || [];
        return teachers.filter(teacher =>
            teacher.teacherName.toLowerCase().includes(query.toLowerCase()) ||
            teacher.teacherId.toLowerCase().includes(query.toLowerCase()) ||
            teacher.teacherSpecialization.toLowerCase().includes(query.toLowerCase())
        );
    }

    // الحصول على إحصائيات مفصلة
    getDetailedStatistics() {
        const teachers = app.loadData('schoolTeachers') || [];

        const stats = {
            total: teachers.length,
            byPosition: {},
            bySpecialization: {},
            byQualification: {},
            recentHires: teachers.filter(t => {
                if (!t.teacherJoinDate) return false;
                const joinDate = new Date(t.teacherJoinDate);
                const sixMonthsAgo = new Date();
                sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
                return joinDate >= sixMonthsAgo;
            }).length
        };

        // إحصائيات حسب المنصب
        teachers.forEach(t => {
            stats.byPosition[t.teacherPosition] = (stats.byPosition[t.teacherPosition] || 0) + 1;
        });

        // إحصائيات حسب التخصص
        teachers.forEach(t => {
            stats.bySpecialization[t.teacherSpecialization] = (stats.bySpecialization[t.teacherSpecialization] || 0) + 1;
        });

        // إحصائيات حسب المؤهل
        teachers.forEach(t => {
            if (t.teacherQualification) {
                stats.byQualification[t.teacherQualification] = (stats.byQualification[t.teacherQualification] || 0) + 1;
            }
        });

        return stats;
    }
}

// تهيئة مدير المعلمين
const teachersManager = new TeachersManager();

// دوال مساعدة للاستخدام العام
window.TeachersManager = TeachersManager;
window.teachersManager = teachersManager;