const fs = require('fs');
const { Course, Lesson, LessonAttachment, Exam, Question, Submission, User, Notice } = require('../models/index');
const bcrypt = require('bcryptjs');

module.exports = {
    getAdminDashboard: async (req, res) => {
        try {
            const courses = await Course.findAll({ raw: true });
            const users = await User.findAll({ 
                order: [['name', 'ASC']],
                raw: true 
            });
            const notices = await Notice.findAll({
                include: [{ model: User, as: 'author', attributes: ['name'] }],
                order: [['created_at', 'DESC']]
            });

            // Exams com cursos e qtd de questões
            const exams = await Exam.findAll({
                include: [{ model: Course }, { model: Question, as: 'questions' }],
                order: [['created_at', 'DESC']]
            });

            // Alunos para seção de boletins
            const students = await User.findAll({
                where: { role: 'student' },
                order: [['name', 'ASC']],
                raw: true
            });

            res.render('admin/dashboard', { 
                courses, 
                users, 
                notices: notices.map(n => n.get({ plain: true })),
                exams: exams.map(e => ({
                    ...e.get({ plain: true }),
                    questionCount: e.questions ? e.questions.length : 0,
                    courseTitle: e.Course ? e.Course.title : 'Sem Curso'
                })),
                students,
                isTeacher: true 
            });
        } catch(err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },
    
    getCourseEdit: async (req, res) => {
        try {
            const course = await Course.findByPk(req.params.id, { raw: true });
            const lessons = await Lesson.findAll({ where: { course_id: req.params.id }, raw: true });
            const attachments = await LessonAttachment.findAll({
                include: [{
                    model: Lesson,
                    as: 'lesson',
                    attributes: ['id', 'title', 'course_id'],
                    where: { course_id: req.params.id }
                }],
                order: [['created_at', 'DESC']]
            });

            res.render('admin/course_edit', {
                course,
                lessons,
                attachments: attachments.map((attachment) => attachment.get({ plain: true })),
                isTeacher: true
            });
        } catch(err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    createCourse: async (req, res) => {
        const { title, description, imageUrl } = req.body;
        await Course.create({ title, description, imageUrl });
        res.redirect('/admin');
    },

    updateCourse: async (req, res) => {
        const { title, description, imageUrl } = req.body;
        await Course.update({ title, description, imageUrl }, { where: { id: req.params.id } });
        res.redirect(`/admin/courses/${req.params.id}`);
    },

    createLesson: async (req, res) => {
        let { title, contentType, mediaUrl } = req.body;
        
        // Formatar links do YouTube automaticamente para iframe embed
        if (contentType === 'iframe' && mediaUrl) {
            let videoId = null;
            if (mediaUrl.includes('youtube.com/watch')) {
                const urlParams = new URLSearchParams(mediaUrl.split('?')[1]);
                videoId = urlParams.get('v');
            } else if (mediaUrl.includes('youtu.be/')) {
                videoId = mediaUrl.split('youtu.be/')[1].split('?')[0];
            }
            
            if (videoId) {
                mediaUrl = `https://www.youtube.com/embed/${videoId}?rel=0`;
            }
        }

        await Lesson.create({
            title,
            contentType,
            mediaUrl,
            course_id: req.params.id
        });
        res.redirect(`/admin/courses/${req.params.id}`);
    },

    deleteLesson: async (req, res) => {
        await Lesson.destroy({ where: { id: req.params.lessonId, course_id: req.params.id } });
        res.redirect(`/admin/courses/${req.params.id}`);
    },

    uploadLessonAttachments: async (req, res) => {
        const { id } = req.params;
        const { lessonId, title } = req.body;

        try {
            const lesson = await Lesson.findOne({
                where: { id: lessonId, course_id: id },
                raw: true
            });

            if (!lesson) {
                if (req.files) {
                    req.files.forEach((file) => {
                        if (file.path && fs.existsSync(file.path)) {
                            fs.unlinkSync(file.path);
                        }
                    });
                }
                req.flash('error_msg', 'Selecione uma materia valida para anexar os arquivos.');
                return res.redirect(`/admin/courses/${id}`);
            }

            if (!req.files || req.files.length === 0) {
                req.flash('error_msg', 'Envie pelo menos um arquivo para a materia.');
                return res.redirect(`/admin/courses/${id}`);
            }

            const baseTitle = title && title.trim() !== '' ? title.trim() : null;

            await LessonAttachment.bulkCreate(req.files.map((file, index) => ({
                lesson_id: lessonId,
                title: baseTitle
                    ? req.files.length === 1
                        ? baseTitle
                        : `${baseTitle} ${index + 1}`
                    : file.originalname,
                originalName: file.originalname,
                storedName: file.filename,
                mimeType: file.mimetype || 'application/octet-stream',
                fileSize: file.size,
                storagePath: file.path
            })));

            req.flash('success_msg', `${req.files.length} arquivo(s) enviado(s) com sucesso.`);
            return res.redirect(`/admin/courses/${id}`);
        } catch (err) {
            console.error(err);

            if (req.files) {
                req.files.forEach((file) => {
                    if (file.path && fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            }

            req.flash('error_msg', 'Erro ao enviar os arquivos da materia.');
            return res.redirect(`/admin/courses/${id}`);
        }
    },

    deleteLessonAttachment: async (req, res) => {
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
                req.flash('error_msg', 'Arquivo nao encontrado.');
                return res.redirect(`/admin/courses/${id}`);
            }

            if (attachment.storagePath && fs.existsSync(attachment.storagePath)) {
                fs.unlinkSync(attachment.storagePath);
            }

            await attachment.destroy();
            req.flash('success_msg', 'Arquivo removido com sucesso.');
            return res.redirect(`/admin/courses/${id}`);
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao remover arquivo.');
            return res.redirect(`/admin/courses/${req.params.id}`);
        }
    },

    createUser: async (req, res) => {
        try {
            let { cpf, name, email, password, role } = req.body;
            
            // Handle case where role might be sent as an array (common in some form setups)
            if (Array.isArray(role)) {
                role = role[role.length - 1];
            }
            
            // Clean CPF (remove dots and dashes if any)
            cpf = cpf.replace(/\D/g, '');

            // Check if user already exists by CPF
            const existingCpf = await User.findOne({ where: { cpf } });
            if (existingCpf) {
                req.flash('error_msg', 'Já existe um usuário cadastrado com este CPF.');
                return res.redirect('/admin');
            }

            // Check if user already exists by Email
            const existingEmail = await User.findOne({ where: { email } });
            if (existingEmail) {
                req.flash('error_msg', 'Este e-mail já está sendo usado por outro usuário.');
                return res.redirect('/admin');
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            await User.create({
                cpf,
                name,
                email,
                password: hashedPassword,
                role: role || 'student'
            });
            
            req.flash('success_msg', `Usuário ${name} criado com sucesso!`);
            res.redirect('/admin');
        } catch (err) {
            console.error('Error creating user:', err);
            let errorMessage = 'Erro interno ao criar usuário. Verifique os dados e tente novamente.';
            
            if (err.name === 'SequelizeUniqueConstraintError') {
                errorMessage = 'CPF ou E-mail já cadastrado.';
            }
            
            req.flash('error_msg', errorMessage);
            res.redirect('/admin');
        }
    },

    getUserEdit: async (req, res) => {
        try {
            const userToEdit = await User.findByPk(req.params.id, { raw: true });
            if (!userToEdit) return res.status(404).send('Usuário não encontrado');
            res.render('admin/user_edit', { userToEdit, isTeacher: true });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    updateUser: async (req, res) => {
        try {
            let { cpf, name, email, password, role } = req.body;
            cpf = cpf.replace(/\D/g, '');
            
            const updateData = { cpf, name, email, role };
            if (password && password.trim() !== '') {
                updateData.password = await bcrypt.hash(password, 10);
            }

            await User.update(updateData, { where: { id: req.params.id } });
            req.flash('success_msg', 'Usuário atualizado com sucesso!');
            res.redirect('/admin');
        } catch (err) {
            console.error('Error updating user:', err);
            req.flash('error_msg', 'Erro ao atualizar usuário.');
            res.redirect('/admin');
        }
    },

    toggleUserActiveStatus: async (req, res) => {
        try {
            const user = await User.findByPk(req.params.id);

            if (!user) {
                req.flash('error_msg', 'Usuário não encontrado.');
                return res.redirect('/admin');
            }

            if (String(user.id) === String(req.user.id)) {
                req.flash('error_msg', 'Você não pode inativar a sua própria conta.');
                return res.redirect(`/admin/users/${req.params.id}`);
            }

            user.isActive = !user.isActive;
            await user.save();

            req.flash(
                'success_msg',
                user.isActive
                    ? 'Conta reativada com sucesso.'
                    : 'Conta inativada com sucesso. O aluno não conseguirá acessar o sistema.'
            );
            return res.redirect(`/admin/users/${req.params.id}`);
        } catch (err) {
            console.error('Error toggling user active status:', err);
            req.flash('error_msg', 'Erro ao alterar o status da conta.');
            return res.redirect(`/admin/users/${req.params.id}`);
        }
    },

    deleteUser: async (req, res) => {
        try {
            if (req.params.id == req.user.id) {
                req.flash('error_msg', 'Você não pode excluir a si mesmo.');
                return res.redirect('/admin');
            }
            await User.destroy({ where: { id: req.params.id } });
            req.flash('success_msg', 'Usuário excluído!');
            res.redirect('/admin');
        } catch (err) {
            console.error(err);
            res.redirect('/admin');
        }
    },

    createNotice: async (req, res) => {
        try {
            const { title, content, category, imageUrl } = req.body;
            await Notice.create({
                title,
                content,
                category,
                imageUrl,
                author_id: req.user.id
            });
            req.flash('success_msg', 'Aviso publicado com sucesso!');
            res.redirect('/admin');
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao publicar aviso.');
            res.redirect('/admin');
        }
    },

    deleteNotice: async (req, res) => {
        try {
            await Notice.destroy({ where: { id: req.params.id } });
            req.flash('success_msg', 'Aviso removido!');
            res.redirect('/admin');
        } catch (err) {
            console.error(err);
            res.redirect('/admin');
        }
    },

    // ============ EXAMS MANAGEMENT ============

    createExam: async (req, res) => {
        try {
            const { title, durationMinutes, passingScore, course_id } = req.body;
            await Exam.create({
                title,
                durationMinutes: parseInt(durationMinutes),
                passingScore: parseFloat(passingScore) || 60.00,
                course_id: parseInt(course_id)
            });
            req.flash('success_msg', 'Prova criada com sucesso!');
            res.redirect('/admin#provas');
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao criar prova.');
            res.redirect('/admin');
        }
    },

    deleteExam: async (req, res) => {
        try {
            await Question.destroy({ where: { exam_id: req.params.id } });
            await Submission.destroy({ where: { exam_id: req.params.id } });
            await Exam.destroy({ where: { id: req.params.id } });
            req.flash('success_msg', 'Prova excluída!');
            res.redirect('/admin');
        } catch (err) {
            console.error(err);
            res.redirect('/admin');
        }
    },

    getExamEdit: async (req, res) => {
        try {
            const exam = await Exam.findByPk(req.params.id, {
                include: [{ model: Course }, { model: Question, as: 'questions' }]
            });
            if (!exam) return res.status(404).send('Prova não encontrada');
            const courses = await Course.findAll({ raw: true });
            const examPlain = exam.get({ plain: true });
            res.render('admin/exam_edit', { exam: examPlain, courses, isTeacher: true });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    createQuestion: async (req, res) => {
        try {
            const { questionText, optionA, optionB, optionC, optionD, correctOption } = req.body;
            const { examId } = req.params;
            await Question.create({
                questionText,
                optionA,
                optionB,
                optionC,
                optionD,
                correctOption,
                exam_id: parseInt(examId)
            });
            req.flash('success_msg', 'Questão adicionada!');
            res.redirect(`/admin/exams/${examId}/edit`);
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao adicionar questão.');
            res.redirect(`/admin/exams/${req.params.examId}/edit`);
        }
    },

    deleteQuestion: async (req, res) => {
        try {
            await Question.destroy({ where: { id: req.params.questionId, exam_id: req.params.examId } });
            req.flash('success_msg', 'Questão removida!');
            res.redirect(`/admin/exams/${req.params.examId}/edit`);
        } catch (err) {
            console.error(err);
            res.redirect(`/admin/exams/${req.params.examId}/edit`);
        }
    },

    // ============ STUDENT BOLETIM (GRADE OVERRIDE) ============

    getStudentBoletim: async (req, res) => {
        try {
            const student = await User.findByPk(req.params.userId, { raw: true });
            if (!student || student.role !== 'student') return res.status(404).send('Aluno não encontrado');

            const courses = await Course.findAll({
                order: [['title', 'ASC']],
                include: [{
                    model: Exam,
                    as: 'exams',
                    order: [['title', 'ASC']],
                    include: [{
                        model: Submission,
                        as: 'submissions',
                        where: { user_id: req.params.userId },
                        required: false
                    }]
                }]
            });

            const boletimData = courses.map(course => {
                const cp = course.get({ plain: true });
                const exams = (cp.exams || []).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')).map(exam => {
                    const sub = exam.submissions && exam.submissions.length > 0 ? exam.submissions[0] : null;
                    return {
                        id: exam.id,
                        title: exam.title,
                        passingScore: exam.passingScore,
                        submissionId: sub ? sub.id : null,
                        score: sub ? parseFloat(sub.score).toFixed(1) : null,
                        status: sub ? sub.status : 'not_taken'
                    };
                });
                return { ...cp, exams, hasExams: exams.length > 0 };
            });

            res.render('admin/student_boletim', { student, boletimData, isTeacher: true });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro no servidor');
        }
    },

    updateStudentGrade: async (req, res) => {
        try {
            const { submissionId, score } = req.body;
            const { userId } = req.params;
            const parsedScore = parseFloat(score);

            if (isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100) {
                req.flash('error_msg', 'Nota inválida. Deve ser entre 0 e 100.');
                return res.redirect(`/admin/students/${userId}/boletim`);
            }

            await Submission.update(
                { score: parsedScore, status: 'completed' },
                { where: { id: submissionId, user_id: userId } }
            );

            req.flash('success_msg', 'Nota atualizada com sucesso!');
            res.redirect(`/admin/students/${userId}/boletim`);
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao atualizar nota.');
            res.redirect(`/admin/students/${req.params.userId}/boletim`);
        }
    },

    // ============ USER CONTENT ACCESS DATE ============

    updateUserContentDate: async (req, res) => {
        try {
            const { contentAccessDate } = req.body;
            const { id } = req.params;

            // Allow clearing the date (empty string → null)
            const dateValue = contentAccessDate && contentAccessDate.trim() !== '' ? contentAccessDate : null;

            await User.update(
                { contentAccessDate: dateValue },
                { where: { id } }
            );

            req.flash('success_msg', dateValue
                ? `Data de acesso ao conteúdo definida para ${dateValue}.`
                : 'Restrição de data de acesso removida com sucesso.');
            res.redirect(`/admin/users/${id}`);
        } catch (err) {
            console.error('Erro ao atualizar data de acesso:', err);
            req.flash('error_msg', 'Erro ao atualizar data de acesso ao conteúdo.');
            res.redirect(`/admin/users/${req.params.id}`);
        }
    }
}
