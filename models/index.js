const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Models
const User = sequelize.define('User', {
    cpf: { type: DataTypes.STRING, unique: 'unique_cpf_index', allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, unique: 'unique_email_index', allowNull: false },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('student', 'teacher'), defaultValue: 'student' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    lastViewedNotices: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'last_viewed_notices' },
    contentAccessDate: { type: DataTypes.DATEONLY, allowNull: true, defaultValue: null, field: 'content_access_date' }
}, { tableName: 'users', timestamps: true, createdAt: 'created_at', updatedAt: false });

const Course = sequelize.define('Course', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'image_url' }
}, { tableName: 'courses', timestamps: true, createdAt: 'created_at', updatedAt: false });

const Lesson = sequelize.define('Lesson', {
    title: { type: DataTypes.STRING, allowNull: false },
    contentType: { type: DataTypes.ENUM('video', 'iframe'), defaultValue: 'video', field: 'content_type' },
    mediaUrl: { type: DataTypes.STRING(500), allowNull: false, field: 'media_url' }
}, { tableName: 'lessons', timestamps: false });

const LessonAttachment = sequelize.define('LessonAttachment', {
    title: { type: DataTypes.STRING, allowNull: false },
    originalName: { type: DataTypes.STRING, allowNull: false, field: 'original_name' },
    storedName: { type: DataTypes.STRING, allowNull: false, field: 'stored_name' },
    mimeType: { type: DataTypes.STRING(255), allowNull: false, field: 'mime_type' },
    fileSize: { type: DataTypes.INTEGER, allowNull: false, field: 'file_size' },
    storagePath: { type: DataTypes.STRING(500), allowNull: false, field: 'storage_path' }
}, { tableName: 'lesson_attachments', timestamps: true, createdAt: 'created_at', updatedAt: false });

const Exam = sequelize.define('Exam', {
    title: { type: DataTypes.STRING, allowNull: false },
    durationMinutes: { type: DataTypes.INTEGER, allowNull: false, field: 'duration_minutes' },
    passingScore: { type: DataTypes.DECIMAL(5, 2), defaultValue: 60.00, field: 'passing_score' }
}, { tableName: 'exams', timestamps: true, createdAt: 'created_at', updatedAt: false });

const Question = sequelize.define('Question', {
    questionText: { type: DataTypes.TEXT, allowNull: false, field: 'question_text' },
    optionA: { type: DataTypes.STRING, allowNull: false, field: 'option_a' },
    optionB: { type: DataTypes.STRING, allowNull: false, field: 'option_b' },
    optionC: { type: DataTypes.STRING, allowNull: false, field: 'option_c' },
    optionD: { type: DataTypes.STRING, allowNull: false, field: 'option_d' },
    correctOption: { type: DataTypes.CHAR(1), allowNull: false, field: 'correct_option' }
}, { tableName: 'questions', timestamps: false });

const Submission = sequelize.define('Submission', {
    score: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0.00 },
    status: { type: DataTypes.ENUM('in_progress', 'completed'), defaultValue: 'in_progress' },
    startTime: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'start_time' },
    endTime: { type: DataTypes.DATE, field: 'end_time' }
}, { tableName: 'submissions', timestamps: false });

const LessonProgress = sequelize.define('LessonProgress', {
    completed: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { tableName: 'lesson_progress', timestamps: true, createdAt: 'created_at', updatedAt: false });

const Notice = sequelize.define('Notice', {
    title: { type: DataTypes.STRING, allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.STRING, defaultValue: 'Geral' },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'image_url' }
}, { tableName: 'notices', underscored: true, timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

// Relationships
Course.hasMany(Lesson, { foreignKey: 'course_id', as: 'lessons' });
Lesson.belongsTo(Course, { foreignKey: 'course_id' });

Lesson.hasMany(LessonAttachment, { foreignKey: 'lesson_id', as: 'attachments' });
LessonAttachment.belongsTo(Lesson, { foreignKey: 'lesson_id', as: 'lesson' });

Course.hasMany(Exam, { foreignKey: 'course_id', as: 'exams' });
Exam.belongsTo(Course, { foreignKey: 'course_id' });

Exam.hasMany(Question, { foreignKey: 'exam_id', as: 'questions' });
Question.belongsTo(Exam, { foreignKey: 'exam_id' });

User.hasMany(Submission, { foreignKey: 'user_id', as: 'submissions' });
Submission.belongsTo(User, { foreignKey: 'user_id' });

Exam.hasMany(Submission, { foreignKey: 'exam_id', as: 'submissions' });
Submission.belongsTo(Exam, { foreignKey: 'exam_id', as: 'examInfo' });

User.belongsToMany(Lesson, { through: LessonProgress, foreignKey: 'user_id', as: 'completedLessons' });
Lesson.belongsToMany(User, { through: LessonProgress, foreignKey: 'lesson_id', as: 'studentsCompleted' });

LessonProgress.belongsTo(Lesson, { foreignKey: 'lesson_id' });
LessonProgress.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Notice, { foreignKey: 'author_id', as: 'notices' });
Notice.belongsTo(User, { foreignKey: 'author_id', as: 'author' });

module.exports = {
    sequelize,
    User,
    Course,
    Lesson,
    LessonAttachment,
    Exam,
    Question,
    Submission,
    LessonProgress,
    Notice
};
