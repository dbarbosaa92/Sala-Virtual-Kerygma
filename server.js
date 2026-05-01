const express = require('express');
const session = require('express-session');
const { DataTypes } = require('sequelize');
const { engine } = require('express-handlebars');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const flash = require('connect-flash');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const path = require('path');
const { sequelize, User, Course, Lesson, Exam, Question, Notice } = require('./models/index');

const app = express();

app.use(express.static(path.join(__dirname, 'public')))

// Passport config
passport.use(new LocalStrategy({
    usernameField: 'cpf',
    passwordField: 'password'
}, async (cpf, password, done) => {
    try {
        const user = await User.findOne({ where: { cpf } });
        if (!user) {
            return done(null, false, { message: 'CPF não encontrado.' });
        }

        if (!user.isActive) {
            return done(null, false, { message: 'Conta inativa. Procure a administração do Kerygma.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (isMatch) {
            return done(null, user);
        } else {
            return done(null, false, { message: 'Senha incorreta.' });
        }
    } catch (err) {
        return done(err);
    }
}));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findByPk(id);
        done(null, user ? user.get({ plain: true }) : null);
    } catch (err) {
        done(err, null);
    }
});

// Handlebars Helpers
const hbs = engine({
    extname: '.handlebars',
    defaultLayout: 'main',
    helpers: {
        eq: (a, b) => a == b,
        ne: (a, b) => a != b,
        gte: (a, b) => parseFloat(a) >= parseFloat(b),
        toFloat: (val) => parseFloat(val) || 0,
        inc: (val) => parseInt(val) + 1,
        json: (context) => JSON.stringify(context)
    }
});

app.engine('.handlebars', hbs);
app.set('view engine', '.handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());

app.use(session({
    secret: process.env.SESSION_SECRET || 'secret',
    resave: true,
    saveUninitialized: true
}));

app.use(flash());

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
    if (req.isAuthenticated() && req.user && req.user.isActive === false) {
        return req.logout((err) => {
            if (err) return next(err);
            req.flash('error_msg', 'Sua conta está inativa. Procure a administração do Kerygma.');
            return res.redirect('/');
        });
    }

    return next();
});

// Global variables for flash messages and notifications
app.use(async (req, res, next) => {
    res.locals.success_msg = req.flash('success_msg');
    res.locals.error_msg = req.flash('error_msg');
    res.locals.error = req.flash('error'); // Passport sets flash messages in 'error'
    res.locals.user = req.user || null;

    if (req.user) {
        try {
            const latestNotice = await Notice.findOne({
                order: [['created_at', 'DESC']]
            });

            if (latestNotice) {
                const lastViewed = req.user.lastViewedNotices || new Date(0);
                // Usamos created_at para comparação conforme aviso do usuário
                res.locals.hasNewNotices = new Date(latestNotice.created_at) > new Date(lastViewed);
            } else {
                res.locals.hasNewNotices = false;
            }
        } catch (err) {
            console.error('Erro ao verificar novos avisos:', err);
            res.locals.hasNewNotices = false;
        }
    } else {
        res.locals.hasNewNotices = false;
    }
    next();
});

const indexRoutes = require('./routes/index');
app.use('/', indexRoutes);

app.get('/mock-login', async (req, res) => {
    // This route is for testing purposes, but we should probably remove it later
    let user = await User.findOne({ where: { cpf: '12345678900' } });
    if (!user) {
        const hashedPassword = await bcrypt.hash('123456', 10);
        user = await User.create({
            cpf: '12345678900',
            name: 'Professor Teste',
            email: 'professor@elearning.com',
            password: hashedPassword,
            role: 'teacher'
        });
    } else {
        const hashedPassword = await bcrypt.hash('123456', 10);
        await user.update({ role: 'teacher', name: 'Professor Teste', email: 'professor@elearning.com', password: hashedPassword });
    }

    req.login(user.get({ plain: true }), (err) => {
        if (err) return console.error(err);
        res.redirect('/dashboard');
    });
});

const PORT = process.env.PORT || 3000;

sequelize.sync().then(async () => {
    console.log('Database synced');

    const queryInterface = sequelize.getQueryInterface();
    const usersTable = await queryInterface.describeTable('users');

    if (!usersTable.is_active) {
        await queryInterface.addColumn('users', 'is_active', {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        });
    }

    // Seed initial admin if empty
    const adminExists = await User.findOne({ where: { role: 'teacher' } });
    if (!adminExists) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await User.create({
            cpf: '00000000000',
            name: 'Administrador',
            email: 'admin@elearning.com',
            password: hashedPassword,
            role: 'teacher'
        });
        console.log('Admin user created: CPF 00000000000, Pass: admin123');
    }

    // Seed initial data if tables are empty
    const courseCount = await Course.count();
    if (courseCount === 0) {
        const course = await Course.create({
            title: 'Curso de Programação Web',
            description: 'Aprenda HTML, CSS, JS e Node'
        });
        await Lesson.create({
            title: 'Introdução ao Node.js',
            contentType: 'video',
            mediaUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
            course_id: course.id
        });
        const exam = await Exam.create({
            title: 'Prova Final de Node.js',
            durationMinutes: 10,
            passingScore: 60.00,
            course_id: course.id
        });
        await Question.bulkCreate([
            { exam_id: exam.id, questionText: 'O que é o Node.js?', optionA: 'Um banco de dados', optionB: 'Um framework front-end', optionC: 'Um runtime Javascript', optionD: 'Um sistema operacional', correctOption: 'C' },
            { exam_id: exam.id, questionText: 'Qual pacote usamos para iniciar um projeto Node?', optionA: 'npm start', optionB: 'npm init', optionC: 'npm run', optionD: 'npm create', correctOption: 'B' }
        ]);
    }

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('Database connection failed', err);
});
