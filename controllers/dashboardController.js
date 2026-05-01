const { Course, Submission, Exam, Lesson, LessonProgress } = require('../models/index');

module.exports = {
    getDashboard: async (req, res) => {
        try {
            const coursesData = await Course.findAll({
                order: [['created_at', 'DESC']],
                raw: true
            });
            
            // Calculate progress for each course
            const courses = [];
            for (let course of coursesData) {
                const totalLessons = await Lesson.count({ where: { course_id: course.id } });
                const progressRecords = await LessonProgress.count({
                    where: { user_id: req.user.id, completed: true },
                    include: [{
                        model: Lesson,
                        as: 'Lesson', // Note: Need to verify if 'Lesson' needs to be mapped differently but we can do a raw join if needed, or simply find all completed lessons for this user, then filter by course check
                        required: true,
                        where: { course_id: course.id }
                    }]
                });
                
                let progressPercent = 0;
                if (totalLessons > 0) {
                    progressPercent = Math.round((progressRecords / totalLessons) * 100);
                }
                
                courses.push({
                    ...course,
                    progressPercent
                });
            }
            
            const submissionsData = await Submission.findAll({
                where: { user_id: req.user.id },
                include: [
                    {
                        model: Exam,
                        as: 'examInfo',
                        include: [{ model: Course }]
                    }
                ],
                order: [['end_time', 'DESC']]
            });
            
            const submissions = submissionsData.map(sub => {
                const subPlain = sub.get({ plain: true });
                return {
                    id: subPlain.id,
                    score: subPlain.score,
                    status: subPlain.status,
                    exam_title: subPlain.examInfo ? subPlain.examInfo.title : 'Prova',
                    course_title: subPlain.examInfo && subPlain.examInfo.Course ? subPlain.examInfo.Course.title : 'Curso'
                };
            });

            const isTeacher = req.user.role === 'teacher';

            res.render('dashboard', {
                name: req.user.name,
                isTeacher,
                courses,
                submissions
            });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    }
};
