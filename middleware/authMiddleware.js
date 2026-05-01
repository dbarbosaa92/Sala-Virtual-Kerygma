module.exports = {
    ensureAuthenticated: (req, res, next) => {
        if (req.isAuthenticated()) {
            return next();
        }
        res.redirect('/');
    },
    ensureGuest: (req, res, next) => {
        if (req.isAuthenticated()) {
            res.redirect('/dashboard');
        } else {
            return next();
        }
    },
    ensureTeacher: (req, res, next) => {
        if (req.isAuthenticated() && req.user.role === 'teacher') {
            return next();
        }
        res.redirect('/dashboard');
    }
}
