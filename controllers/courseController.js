const path = require('path');
const { Course, Lesson, Exam, LessonProgress, User, LessonAttachment } = require('../models/index');
const { Op } = require('sequelize');

const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getFileIcon = (fileName) => {
    const ext = path.extname(fileName || '').toLowerCase();

    if (ext === '.pdf') return 'fa-file-pdf';
    if (ext === '.doc' || ext === '.docx' || ext === '.odt') return 'fa-file-word';
    if (ext === '.ppt' || ext === '.pptx' || ext === '.odp') return 'fa-file-powerpoint';
    if (ext === '.xls' || ext === '.xlsx' || ext === '.ods' || ext === '.csv') return 'fa-file-excel';
    if (ext === '.zip' || ext === '.rar' || ext === '.7z') return 'fa-file-zipper';
    if (ext === '.txt') return 'fa-file-lines';
    return 'fa-file';
};

module.exports = {
    getCourse: async (req, res) => {
        try {
            const { id } = req.params;
            const course = await Course.findByPk(id, { raw: true });
            if (!course) return res.status(404).send('Curso nao encontrado');

            const currentUser = await User.findByPk(req.user.id, { raw: true });
            const accessDate = currentUser && currentUser.contentAccessDate ? currentUser.contentAccessDate : null;

            const lessonWhere = { course_id: id };
            if (accessDate) {
                lessonWhere.created_at = { [Op.gte]: accessDate };
            }

            const lessonsData = await Lesson.findAll({ where: lessonWhere, raw: true });
            const examsData = await Exam.findAll({ where: { course_id: id }, raw: true });
            const progressesData = await LessonProgress.findAll({
                where: { user_id: req.user.id },
                raw: true
            });

            const completedLessonIds = progressesData
                .filter((progress) => progress.completed)
                .map((progress) => progress.lesson_id);

            const lessons = lessonsData.map((lesson) => ({
                ...lesson,
                content_type: lesson.contentType,
                media_url: lesson.mediaUrl,
                completed: completedLessonIds.includes(lesson.id)
            }));

            const exams = examsData.map((exam) => ({
                ...exam,
                duration_minutes: exam.durationMinutes
            }));

            const attachmentRows = await LessonAttachment.findAll({
                include: [{
                    model: Lesson,
                    as: 'lesson',
                    attributes: ['id', 'course_id'],
                    where: { course_id: id }
                }],
                order: [['created_at', 'DESC']]
            });

            const archives = attachmentRows.map((attachment) => {
                const plainAttachment = attachment.get({ plain: true });

                return {
                    id: plainAttachment.id,
                    lesson_id: plainAttachment.lesson_id || (plainAttachment.lesson ? plainAttachment.lesson.id : null),
                    title: plainAttachment.title,
                    original_name: plainAttachment.originalName,
                    file_size_label: formatFileSize(plainAttachment.fileSize),
                    icon: getFileIcon(plainAttachment.originalName)
                };
            });

            let activeLesson = null;
            if (req.query.lesson_id) {
                activeLesson = lessons.find((lesson) => lesson.id == req.query.lesson_id);
            } else if (lessons.length > 0) {
                activeLesson = lessons[0];
            }

            const activeLessonArchives = activeLesson
                ? archives.filter((archive) => String(archive.lesson_id) === String(activeLesson.id))
                : [];

            res.render('course', {
                course,
                lessons,
                archives,
                exams,
                activeLesson,
                activeLessonArchives,
                activeLessonArchiveCount: activeLessonArchives.length
            });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    completeLesson: async (req, res) => {
        try {
            const { id, lessonId } = req.params;
            let progress = await LessonProgress.findOne({
                where: { user_id: req.user.id, lesson_id: lessonId }
            });

            if (progress) {
                progress.completed = true;
                await progress.save();
            } else {
                await LessonProgress.create({
                    user_id: req.user.id,
                    lesson_id: lessonId,
                    completed: true
                });
            }

            res.redirect(`/courses/${id}?lesson_id=${lessonId}`);
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro interno');
        }
    },

    downloadAttachment: async (req, res) => {
        try {
            const { id, attachmentId } = req.params;
            const attachment = await LessonAttachment.findByPk(attachmentId, {
                include: [{
                    model: Lesson,
                    as: 'lesson',
                    attributes: ['id', 'course_id']
                }]
            });

            if (!attachment || !attachment.lesson || String(attachment.lesson.course_id) !== String(id)) {
                return res.status(404).send('Arquivo nao encontrado');
            }

            return res.download(attachment.storagePath, attachment.originalName);
        } catch (err) {
            console.error(err);
            return res.status(500).send('Erro ao baixar arquivo');
        }
    }
};
