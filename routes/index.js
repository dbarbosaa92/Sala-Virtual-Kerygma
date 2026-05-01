const express = require('express');
const router = express.Router();
const passport = require('passport');
const { ensureAuthenticated, ensureGuest, ensureTeacher } = require('../middleware/authMiddleware');
const { attachmentUpload } = require('../middleware/uploadMiddleware');

const dashboardController = require('../controllers/dashboardController');
const courseController = require('../controllers/courseController');
const examController = require('../controllers/examController');
const adminController = require('../controllers/adminController');
const noticeController = require('../controllers/noticeController');
const boletimController = require('../controllers/boletimController');

// Home / Login
router.get('/', ensureGuest, (req, res) => {
    res.render('login', { layout: 'login' });
});

// Auth Routes
router.post('/login', (req, res, next) => {
    passport.authenticate('local', {
        successRedirect: '/dashboard',
        failureRedirect: '/',
        failureFlash: true
    })(req, res, next);
});

router.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        res.redirect('/');
    });
});

// Dashboard
router.get('/dashboard', ensureAuthenticated, dashboardController.getDashboard);

// Boletim
router.get('/boletim', ensureAuthenticated, boletimController.getBoletim);

// Notices (Everyone)
router.get('/notices', ensureAuthenticated, noticeController.getNotices);

// Courses
router.get('/courses/:id', ensureAuthenticated, courseController.getCourse);
router.post('/courses/:id/lesson/:lessonId/complete', ensureAuthenticated, courseController.completeLesson);
router.get('/courses/:id/attachments/:attachmentId/download', ensureAuthenticated, courseController.downloadAttachment);

// Exams
router.get('/exams/:id', ensureAuthenticated, examController.startExam);
router.post('/exams/:id/submit', ensureAuthenticated, examController.submitExam);

// Admin Routes (Teacher only)
router.get('/admin', ensureTeacher, adminController.getAdminDashboard);
router.post('/admin/courses', ensureTeacher, adminController.createCourse);
router.get('/admin/courses/:id', ensureTeacher, adminController.getCourseEdit);
router.post('/admin/courses/:id/update', ensureTeacher, adminController.updateCourse);
router.post('/admin/courses/:id/lessons', ensureTeacher, adminController.createLesson);
router.post('/admin/courses/:id/lessons/:lessonId/delete', ensureTeacher, adminController.deleteLesson);
router.post('/admin/courses/:id/attachments', ensureTeacher, (req, res, next) => {
    attachmentUpload.array('attachments', 10)(req, res, (err) => {
        if (!err) return next();

        const message = err.message === 'Tipo de arquivo nao permitido.'
            ? 'Envie apenas arquivos suportados: PDF, Word, Excel, PowerPoint, ZIP e similares.'
            : err.code === 'LIMIT_FILE_SIZE'
                ? 'Cada arquivo pode ter no maximo 25 MB.'
                : 'Nao foi possivel processar o upload dos arquivos.';

        req.flash('error_msg', message);
        return res.redirect(`/admin/courses/${req.params.id}`);
    });
}, adminController.uploadLessonAttachments);
router.post('/admin/courses/:id/attachments/:attachmentId/delete', ensureTeacher, adminController.deleteLessonAttachment);

// User Management (Admin only)
router.post('/admin/users', ensureTeacher, adminController.createUser);
router.get('/admin/users/:id', ensureTeacher, adminController.getUserEdit);
router.post('/admin/users/:id/update', ensureTeacher, adminController.updateUser);
router.post('/admin/users/:id/toggle-active', ensureTeacher, adminController.toggleUserActiveStatus);
router.post('/admin/users/:id/delete', ensureTeacher, adminController.deleteUser);
router.post('/admin/users/:id/content-date', ensureTeacher, adminController.updateUserContentDate);

// Notice Management (Admin only)
router.post('/admin/notices', ensureTeacher, adminController.createNotice);
router.post('/admin/notices/:id/delete', ensureTeacher, adminController.deleteNotice);

// Exam Management (Admin only)
router.post('/admin/exams', ensureTeacher, adminController.createExam);
router.get('/admin/exams/:id/edit', ensureTeacher, adminController.getExamEdit);
router.post('/admin/exams/:id/delete', ensureTeacher, adminController.deleteExam);
router.post('/admin/exams/:examId/questions', ensureTeacher, adminController.createQuestion);
router.post('/admin/exams/:examId/questions/:questionId/delete', ensureTeacher, adminController.deleteQuestion);

// Student Boletim (Admin only)
router.get('/admin/students/:userId/boletim', ensureTeacher, adminController.getStudentBoletim);
router.post('/admin/students/:userId/grade', ensureTeacher, adminController.updateStudentGrade);

module.exports = router;
