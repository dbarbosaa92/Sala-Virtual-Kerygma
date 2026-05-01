const { Notice, User } = require('../models/index');

module.exports = {
    getNotices: async (req, res) => {
        try {
            const notices = await Notice.findAll({
                include: [{ model: User, as: 'author', attributes: ['name'] }],
                order: [['created_at', 'DESC']]
            });

            // Atualiza a data de última visualização para o usuário logado
            if (req.user) {
                await User.update(
                    { lastViewedNotices: new Date() },
                    { where: { id: req.user.id } }
                );
            }

            res.render('notices', {
                notices: notices.map(n => n.get({ plain: true })),
                user: req.user
            });
        } catch (err) {
            console.error(err);
            res.status(500).send('Erro ao carregar avisos');
        }
    }
};
