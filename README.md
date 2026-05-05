# موقع مدرسة كرة القدم

مشروع Node.js بسيط لإدارة مدرسة كرة قدم، يحتوي على:

- صفحة رئيسية لعرض الأخبار والحصص.
- تسجيل دخول للأدمن والمسؤولين والطلاب والأولياء.
- لوحة تحكم حسب الصلاحيات.
- نشر أخبار وشروحات من طرف الأدمن أو المسؤولين.
- إضافة الإعلانات، اللاعبين، وجداول التدريبات.
- إدارة المستخدمين من طرف الأدمن فقط.
- قاعدة بيانات SQLite محلية.

## التشغيل محليا

```bash
npm install
npm start
```

ثم افتح:

```text
http://localhost:3000
```

## حسابات تجريبية

| الدور | البريد | كلمة المرور |
|---|---|---|
| أدمن | admin@school.com | admin123 |
| مسؤول/مدرب | staff@school.com | staff123 |
| طالب | student@school.com | student123 |
| ولي | parent@school.com | parent123 |

## رفعه على GitHub

1. فك ضغط الملف.
2. افتح المجلد في VS Code.
3. نفذ الأوامر:

```bash
git init
git add .
git commit -m "Initial football school portal"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

## ملاحظات مهمة

- غيّر `SESSION_SECRET` عند النشر.
- المشروع تعليمي وجاهز كبداية. يمكن تطويره بإضافة رفع الصور، الدفع الإلكتروني، إشعارات واتساب، وحضور اللاعبين.
