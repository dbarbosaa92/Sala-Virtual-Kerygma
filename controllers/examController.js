const { Exam, Question, Submission } = require('../models/index');

module.exports = {
    startExam: async (req, res) => {
        try {
            const { id } = req.params;
            const exam = await Exam.findByPk(id, { raw: true });
            if (!exam) return res.status(404).send('Prova não encontrada');

            let submission = await Submission.findOne({
                where: { user_id: req.user.id, exam_id: exam.id, status: 'in_progress' }
            });

            if (!submission) {
                const completed = await Submission.findOne({
                    where: { user_id: req.user.id, exam_id: exam.id, status: 'completed' }
                });

                if (completed) {
                    return res.redirect('/dashboard');
                }

                submission = await Submission.create({
                    user_id: req.user.id,
                    exam_id: exam.id,
                    status: 'in_progress'
                });
            }

            const submissionData = submission.get ? submission.get({ plain: true }) : submission;

            const questions = await Question.findAll({
                where: { exam_id: id },
                attributes: ['id', 'questionText', 'optionA', 'optionB', 'optionC', 'optionD'],
                raw: true
            });

            const startTime = new Date(submissionData.startTime).getTime();
            const maxTimeMs = exam.durationMinutes * 60 * 1000;
            const remainingTimeMs = maxTimeMs - (Date.now() - startTime);

            if (remainingTimeMs <= 0) {
                await Submission.update({ score: 0, status: 'completed', endTime: new Date() }, { where: { id: submissionData.id } });
                return res.redirect('/dashboard');
            }

            const formattedQuestions = questions.map(q => ({
                id: q.id,
                question_text: q.questionText,
                option_a: q.optionA,
                option_b: q.optionB,
                option_c: q.optionC,
                option_d: q.optionD
            }));

            // Map exam values
            const formattedExam = {
                ...exam,
                duration_minutes: exam.durationMinutes
            };

            res.render('exam', {
                exam: formattedExam,
                questions: formattedQuestions,
                submissionId: submissionData.id,
                remainingTimeSeconds: Math.floor(remainingTimeMs / 1000)
            });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    submitExam: async (req, res) => {
        try {
            const { id } = req.params;
            const { submissionId, answers } = req.body;

            const submission = await Submission.findOne({
                where: { user_id: req.user.id, exam_id: id }
            });

            if (!submission || submission.id != submissionId || submission.status === 'completed') {
                return res.status(400).send('Submissão inválida ou já completada');
            }

            const questions = await Question.findAll({ where: { exam_id: id }, raw: true });
            let correctCount = 0;

            for (let q of questions) {
                const userAnswer = answers['q_' + q.id];
                if (userAnswer && userAnswer === q.correctOption) {
                    correctCount++;
                }
            }

            const score = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;

            await Submission.update(
                { score, status: 'completed', endTime: new Date() },
                { where: { id: submissionId } }
            );

            res.json({ success: true, score: score });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    }
}
