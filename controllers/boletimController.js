const { Course, Exam, Submission } = require('../models/index');

function formatPercent(value) {
    return `${parseFloat(value).toFixed(1)}%`;
}

function formatPassingScore(exams) {
    if (!exams.length) return '--';

    const scores = [...new Set(exams.map((exam) => parseFloat(exam.passingScore).toFixed(0)))];
    if (scores.length === 1) {
        return `${scores[0]}%`;
    }

    const minScore = Math.min(...scores.map(Number));
    return `A partir de ${minScore}%`;
}

module.exports = {
    getBoletim: async (req, res) => {
        try {
            const courses = await Course.findAll({
                order: [['title', 'ASC']],
                include: [
                    {
                        model: Exam,
                        as: 'exams',
                        include: [
                            {
                                model: Submission,
                                as: 'submissions',
                                where: { user_id: req.user.id },
                                required: false
                            }
                        ]
                    }
                ]
            });

            const boletimRows = courses.map((course) => {
                const coursePlain = course.get({ plain: true });
                const exams = (coursePlain.exams || []).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));

                const examDetails = exams.map((exam) => {
                    const submission = exam.submissions && exam.submissions.length > 0
                        ? exam.submissions[0]
                        : null;

                    return {
                        id: exam.id,
                        title: exam.title,
                        passingScore: parseFloat(exam.passingScore),
                        submission
                    };
                });

                const completedExams = examDetails.filter(
                    (exam) => exam.submission && exam.submission.status === 'completed'
                );
                const inProgressExam = examDetails.find(
                    (exam) => exam.submission && exam.submission.status === 'in_progress'
                );
                const pendingExam = examDetails.find((exam) => !exam.submission);

                const approvedCount = completedExams.filter(
                    (exam) => parseFloat(exam.submission.score) >= exam.passingScore
                ).length;
                const failedCount = completedExams.length - approvedCount;

                let score = '--';
                if (completedExams.length > 0) {
                    const totalScore = completedExams.reduce(
                        (sum, exam) => sum + parseFloat(exam.submission.score),
                        0
                    );
                    score = formatPercent(totalScore / completedExams.length);
                }

                let status = 'Nao iniciada';
                let statusClass = 'status-not-started';
                let actionLabel = '';
                let actionHref = '';
                let actionClass = '';

                if (!examDetails.length) {
                    status = 'Sem avaliação';
                    statusClass = 'status-no-exam';
                } else if (inProgressExam) {
                    status = 'Em andamento';
                    statusClass = 'status-in-progress';
                    actionLabel = 'Continuar prova';
                    actionHref = `/exams/${inProgressExam.id}`;
                    actionClass = 'action-warning';
                } else if (pendingExam && completedExams.length === 0) {
                    status = 'Nao iniciada';
                    statusClass = 'status-not-started';
                    actionLabel = 'Iniciar prova';
                    actionHref = `/exams/${pendingExam.id}`;
                    actionClass = 'action-primary';
                } else if (pendingExam) {
                    status = 'Em andamento';
                    statusClass = 'status-in-progress';
                    actionLabel = 'Proxima prova';
                    actionHref = `/exams/${pendingExam.id}`;
                    actionClass = 'action-primary';
                } else if (failedCount > 0) {
                    status = 'Reprovado';
                    statusClass = 'status-failed';
                } else {
                    status = 'Aprovado';
                    statusClass = 'status-approved';
                }

                return {
                    id: coursePlain.id,
                    title: coursePlain.title,
                    assessmentLabel: examDetails.length === 0
                        ? 'Sem avaliação cadastrada'
                        : examDetails.length === 1
                            ? examDetails[0].title
                            : `${examDetails.length} avaliações cadastradas`,
                    progressLabel: examDetails.length === 0
                        ? 'Aguardando configuracao da materia'
                        : `${completedExams.length} de ${examDetails.length} avaliações concluidas`,
                    minimumScore: formatPassingScore(examDetails),
                    score,
                    status,
                    statusClass,
                    actionLabel,
                    actionHref,
                    actionClass
                };
            });

            const summary = {
                totalSubjects: boletimRows.length,
                approvedSubjects: boletimRows.filter((row) => row.status === 'Aprovado').length,
                inProgressSubjects: boletimRows.filter((row) => row.status === 'Em andamento').length,
                pendingSubjects: boletimRows.filter((row) => row.status === 'Não iniciada').length
            };

            res.render('boletim', {
                name: req.user.name,
                isTeacher: req.user.role === 'teacher',
                boletimRows,
                summary
            });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro ao carregar boletim');
        }
    }
};
